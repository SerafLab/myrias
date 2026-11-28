import { Application, Container, Sprite, Texture } from 'pixi.js'
import { Viewport } from 'pixi-viewport'
import type { Poster } from '../library/schema.ts'
import { drawTestPoster } from '../library/test-poster.ts'
import {
  CELL_H,
  CELL_W,
  DETAIL_H,
  DETAIL_W,
  OVERVIEW_H,
  OVERVIEW_W,
  cellAt,
  detailActive,
  visibleCells,
  worldSize,
  zoomLimits,
} from './geometry.ts'
import { Lru } from './lru.ts'

export interface MosaicData {
  cols: number
  rows: number
  /** Poster of every Cell, row-major. */
  posters: Poster[]
  /** Target color of every Cell, sRGB 0..1, r/g/b interleaved (for the Tint). */
  cellColors: Float32Array
}

export interface TooltipState {
  title: string
  year: number
  /** Position inside the viewer, in CSS pixels. */
  x: number
  y: number
  /** Near the right edge: show the tooltip to the left of the pointer. */
  flipX: boolean
  /** Near the bottom edge: show the tooltip above the pointer. */
  flipY: boolean
}

/** Live detail textures at most: bounds GPU memory (~200 KB each) on any screen size. */
const DETAIL_CACHE = 300
/**
 * Detail level only while this many Cells are visible, so they all fit in the cache with room
 * left for small pans. On large screens detail therefore starts at a closer zoom than 48 px.
 */
const DETAIL_MAX_VISIBLE = 240
/** Detail textures drawn per frame, so zooming in does not freeze the page. */
const DETAIL_PER_FRAME = 60

function createCanvas(width: number, height: number): HTMLCanvasElement {
  return Object.assign(document.createElement('canvas'), { width, height })
}

export class MosaicScene {
  private readonly app: Application
  private readonly viewport: Viewport
  private readonly overview = new Sprite()
  private readonly detailLayer = new Container()
  private readonly tintSprite = new Sprite()
  private readonly sprites = new Map<number, Sprite>()
  private readonly cache = new Lru<Texture>(DETAIL_CACHE, (texture) => texture.destroy(true))
  private readonly observer: ResizeObserver
  private readonly abort = new AbortController()
  private data: MosaicData | null = null
  private limits = { min: 1, max: 1 }
  private detailKey = ''
  private frame = 0
  private destroyed = false
  private tint = 0
  private lastLoggedTextures = -1

  private readonly container: HTMLElement
  private readonly onTooltip: (tooltip: TooltipState | null) => void

  private constructor(
    container: HTMLElement,
    app: Application,
    onTooltip: (tooltip: TooltipState | null) => void,
  ) {
    this.container = container
    this.onTooltip = onTooltip
    this.app = app
    const { clientWidth: w, clientHeight: h } = container
    this.viewport = new Viewport({
      screenWidth: w,
      screenHeight: h,
      worldWidth: 1,
      worldHeight: 1,
      events: app.renderer.events,
      ticker: app.ticker,
    })
    this.viewport.drag().pinch().wheel().decelerate().clamp({ direction: 'all', underflow: 'center' })
    this.viewport.addChild(this.overview, this.detailLayer, this.tintSprite)
    this.tintSprite.visible = false
    app.stage.addChild(this.viewport)

    const refresh = () => this.updateDetail()
    this.viewport.on('moved', refresh)
    this.viewport.on('zoomed', refresh)
    this.viewport.on('zoomed', () => this.onTooltip(null))
    this.viewport.on('drag-start', () => this.onTooltip(null))
    this.viewport.on('clicked', (event) => this.showTooltip(event.screen.x, event.screen.y))

    const canvas = app.canvas
    const { signal } = this.abort
    canvas.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerType === 'touch') return
        if (event.buttons !== 0) this.onTooltip(null)
        else this.showTooltipAtClient(event.clientX, event.clientY)
      },
      { signal },
    )
    // A finished tap also fires pointerleave; only a mouse or pen leaving hides the tooltip.
    canvas.addEventListener(
      'pointerleave',
      (event) => {
        if (event.pointerType !== 'touch') this.onTooltip(null)
      },
      { signal },
    )

    this.observer = new ResizeObserver(() => this.resize())
    this.observer.observe(container)
  }

  /**
   * PixiJS initializes asynchronously. The canvas is attached only after init completes, and a
   * caller that unmounted meanwhile destroys the returned scene, so StrictMode's double
   * mount never touches a half-initialized Application.
   */
  static async create(
    container: HTMLElement,
    onTooltip: (tooltip: TooltipState | null) => void,
  ): Promise<MosaicScene> {
    const app = new Application()
    await app.init({
      width: Math.max(1, container.clientWidth),
      height: Math.max(1, container.clientHeight),
      backgroundAlpha: 0,
      antialias: false,
      autoDensity: true,
      resolution: window.devicePixelRatio || 1,
    })
    container.appendChild(app.canvas)
    return new MosaicScene(container, app, onTooltip)
  }

  setTint(tint: number): void {
    this.tint = tint
    this.applyTint()
  }

  private applyTint(): void {
    this.tintSprite.alpha = this.tint
    this.tintSprite.visible = this.tint > 0 && this.data !== null
  }

  setMosaic(data: MosaicData): void {
    const previous = this.data
    const regrid = !previous || previous.cols !== data.cols || previous.rows !== data.rows
    this.data = data
    this.onTooltip(null)

    this.clearDetail()
    this.replaceTexture(this.overview, this.drawOverview(data))
    this.replaceTexture(this.tintSprite, this.drawTint(data), 'nearest')
    this.applyTint()

    const world = worldSize(data.cols, data.rows)
    for (const sprite of [this.overview, this.tintSprite]) {
      sprite.width = world.width
      sprite.height = world.height
    }
    this.applyWorld(regrid)
    this.updateDetail()
  }

  /** Updates viewport size, world size and zoom limits; refits the Mosaic when asked or when it was fitted. */
  private applyWorld(refit: boolean): void {
    if (!this.data) return
    const { clientWidth: w, clientHeight: h } = this.container
    if (w === 0 || h === 0) return
    const wasFitted = Math.abs(this.viewport.scale.x - this.limits.min) < 1e-6
    const world = worldSize(this.data.cols, this.data.rows)
    this.viewport.resize(w, h, world.width, world.height)
    this.limits = zoomLimits(w, h, this.data.cols, this.data.rows)
    this.viewport.clampZoom({ minScale: this.limits.min, maxScale: this.limits.max })
    if (refit || wasFitted) {
      this.viewport.setZoom(this.limits.min, true)
      this.viewport.moveCenter(world.width / 2, world.height / 2)
    } else {
      this.viewport.setZoom(Math.min(this.limits.max, Math.max(this.limits.min, this.viewport.scale.x)), true)
    }
  }

  private resize(): void {
    if (this.destroyed) return
    const { clientWidth: w, clientHeight: h } = this.container
    if (w === 0 || h === 0) return
    this.app.renderer.resize(w, h)
    this.applyWorld(false)
    this.updateDetail()
  }

  private replaceTexture(sprite: Sprite, texture: Texture, scaleMode?: 'nearest'): void {
    if (scaleMode) texture.source.scaleMode = scaleMode
    const old = sprite.texture
    sprite.texture = texture
    if (old !== Texture.EMPTY) old.destroy(true)
  }

  /** One composite texture: every Cell drawn as its Poster at 16x24 px, without text. */
  private drawOverview(data: MosaicData): Texture {
    const canvas = createCanvas(data.cols * OVERVIEW_W, data.rows * OVERVIEW_H)
    const ctx = canvas.getContext('2d')!
    data.posters.forEach((poster, cell) => {
      const i = cell % data.cols
      const j = Math.floor(cell / data.cols)
      drawTestPoster(ctx, i * OVERVIEW_W, j * OVERVIEW_H, OVERVIEW_W, OVERVIEW_H, poster, false)
    })
    return Texture.from(canvas)
  }

  /** One pixel per Cell with its target color; stretched with nearest filtering it is the Tint layer. */
  private drawTint(data: MosaicData): Texture {
    const canvas = createCanvas(data.cols, data.rows)
    const ctx = canvas.getContext('2d')!
    const image = ctx.createImageData(data.cols, data.rows)
    for (let cell = 0; cell < data.cols * data.rows; cell++) {
      for (let k = 0; k < 3; k++) {
        image.data[cell * 4 + k] = Math.round(Math.min(1, Math.max(0, data.cellColors[cell * 3 + k]!)) * 255)
      }
      image.data[cell * 4 + 3] = 255
    }
    ctx.putImageData(image, 0, 0)
    return Texture.from(canvas)
  }

  private drawDetail(poster: Poster): Texture {
    const canvas = createCanvas(DETAIL_W, DETAIL_H)
    drawTestPoster(canvas.getContext('2d')!, 0, 0, DETAIL_W, DETAIL_H, poster, true)
    return Texture.from(canvas)
  }

  private clearDetail(): void {
    for (const sprite of this.sprites.values()) sprite.destroy()
    this.sprites.clear()
    this.cache.clear()
    this.detailKey = ''
    cancelAnimationFrame(this.frame)
    this.logTextures()
  }

  /** Detail level: Posters of visible Cells at full resolution once a Cell is wide enough on screen. */
  private updateDetail(): void {
    const data = this.data
    if (!data || this.destroyed) return
    const bounds = this.viewport.getVisibleBounds()
    const range = visibleCells(bounds.left, bounds.top, bounds.right, bounds.bottom, data.cols, data.rows)
    const visible = range ? (range.i1 - range.i0 + 1) * (range.j1 - range.j0 + 1) : 0
    if (!detailActive(this.viewport.scale.x) || visible > DETAIL_MAX_VISIBLE) {
      if (this.sprites.size > 0) {
        for (const sprite of this.sprites.values()) sprite.destroy()
        this.sprites.clear()
      }
      this.detailKey = ''
      return
    }

    const key = range ? `${range.i0},${range.i1},${range.j0},${range.j1}` : 'none'
    if (key === this.detailKey) return
    this.detailKey = key

    const wanted: number[] = []
    if (range) {
      for (let j = range.j0; j <= range.j1; j++) {
        for (let i = range.i0; i <= range.i1; i++) wanted.push(j * data.cols + i)
      }
    }
    const wantedSet = new Set(wanted)
    for (const [cell, sprite] of this.sprites) {
      if (!wantedSet.has(cell)) {
        sprite.destroy()
        this.sprites.delete(cell)
      }
    }

    // Touch the visible textures so they are the most recently used and never evicted.
    for (const cell of wanted) this.cache.get(cell)

    const centerX = (bounds.left + bounds.right) / 2
    const centerY = (bounds.top + bounds.bottom) / 2
    const missing = wanted
      .filter((cell) => !this.sprites.has(cell))
      .sort((a, b) => this.distance(a, centerX, centerY, data.cols) - this.distance(b, centerX, centerY, data.cols))

    for (const cell of missing.slice(0, DETAIL_PER_FRAME)) {
      let texture = this.cache.get(cell)
      if (!texture) {
        texture = this.drawDetail(data.posters[cell]!)
        this.cache.set(cell, texture)
      }
      const sprite = new Sprite(texture)
      sprite.position.set((cell % data.cols) * CELL_W, Math.floor(cell / data.cols) * CELL_H)
      sprite.width = CELL_W
      sprite.height = CELL_H
      this.detailLayer.addChild(sprite)
      this.sprites.set(cell, sprite)
    }
    this.logTextures()

    if (missing.length > DETAIL_PER_FRAME) {
      // Continue next frame with the remaining Cells.
      this.detailKey = ''
      cancelAnimationFrame(this.frame)
      this.frame = requestAnimationFrame(() => this.updateDetail())
    }
  }

  private distance(cell: number, x: number, y: number, cols: number): number {
    const dx = ((cell % cols) + 0.5) * CELL_W - x
    const dy = (Math.floor(cell / cols) + 0.5) * CELL_H - y
    return dx * dx + dy * dy
  }

  private logTextures(): void {
    if (!import.meta.env.DEV || this.cache.size === this.lastLoggedTextures) return
    this.lastLoggedTextures = this.cache.size
    console.debug(`[mosaic] live detail textures: ${this.cache.size} (limit ${this.cache.capacity})`)
  }

  private showTooltipAtClient(clientX: number, clientY: number): void {
    const rect = this.app.canvas.getBoundingClientRect()
    this.showTooltip(clientX - rect.left, clientY - rect.top)
  }

  private showTooltip(x: number, y: number): void {
    const data = this.data
    if (!data) return
    const world = this.viewport.toWorld(x, y)
    const cell = cellAt(world.x, world.y, data.cols, data.rows)
    if (cell === null) {
      this.onTooltip(null)
      return
    }
    const poster = data.posters[cell]!
    this.onTooltip({
      title: poster.title,
      year: poster.year,
      x,
      y,
      flipX: x > this.container.clientWidth - 220,
      flipY: y > this.container.clientHeight - 80,
    })
  }

  destroy(): void {
    if (this.destroyed) return
    this.destroyed = true
    cancelAnimationFrame(this.frame)
    this.abort.abort()
    this.observer.disconnect()
    // Detail sprites share the cache textures: drop them first, then release the cache.
    this.clearDetail()
    // The viewport leaves the stage when destroyed, so the overview and Tint textures go with it here.
    this.viewport.destroy({ children: true, texture: true, textureSource: true })
    this.app.destroy({ removeView: true }, { children: true, texture: true, textureSource: true })
  }
}

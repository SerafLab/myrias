import { Application, Container, Sprite, Texture } from 'pixi.js'
import { Viewport } from 'pixi-viewport'
import type { Poster } from '../library/schema.ts'
import {
  CELL_H,
  CELL_W,
  OVERVIEW_H,
  OVERVIEW_W,
  cellAt,
  detailLevel,
  nearestFirst,
  visibleCells,
  worldSize,
  zoomLimits,
  type DetailLevel,
} from './geometry.ts'
import { Lru } from './lru.ts'
import { PosterImageQueue, posterUrl, type PosterSize } from './poster-images.ts'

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
  /** Poster path in the index ("/abc.jpg"), for the thumbnail. */
  poster: string
  /** Position inside the viewer, in CSS pixels. */
  x: number
  y: number
  /** Near the right edge: show the tooltip to the left of the pointer. */
  flipX: boolean
  /** Near the bottom edge: show the tooltip above the pointer. */
  flipY: boolean
}

/** Image size and live texture limit per level: bounds GPU memory on any screen size. */
const LEVELS: Record<Exclude<DetailLevel, 'overview'>, { size: PosterSize; width: number; height: number; cache: number }> =
  {
    detail: { size: 'w185', width: 185, height: 278, cache: 300 }, // ~200 KB each, ~60 MB
    closeup: { size: 'w342', width: 342, height: 513, cache: 80 }, // ~700 KB each, ~56 MB
  }
/** The overview canvas is uploaded to the GPU at most this often while Poster images arrive. */
const OVERVIEW_UPLOAD_MS = 250

function destroyTexture(texture: Texture): void {
  const resource: unknown = texture.source.resource
  texture.destroy(true)
  if (resource instanceof ImageBitmap) resource.close()
}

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
  /** Detail and close-up textures by Cell, for the current Mosaic. */
  private readonly caches = {
    detail: new Lru<Texture>(LEVELS.detail.cache, destroyTexture),
    closeup: new Lru<Texture>(LEVELS.closeup.cache, destroyTexture),
  }
  /** Cells whose detail or close-up image is queued or loading. */
  private readonly pending = { detail: new Set<number>(), closeup: new Set<number>() }
  private readonly overviewQueue = new PosterImageQueue(48)
  private readonly detailQueue = new PosterImageQueue(8)
  /** Overview-sized Poster images by Poster id, for the whole session. */
  private readonly thumbnails = new Map<number, ImageBitmap>()
  private overviewUpload = 0
  private readonly observer: ResizeObserver
  /** Pending animation frame of a coalesced resize, or 0. */
  private resizeFrame = 0
  private readonly abort = new AbortController()
  private data: MosaicData | null = null
  private limits = { min: 1, max: 1 }
  private level: DetailLevel = 'overview'
  private visible = new Set<number>()
  private destroyed = false
  private tint = 0
  private lastLoggedTextures = ''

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

    // A layout transition fires many resizes: handle one per frame.
    this.observer = new ResizeObserver(() => {
      if (this.resizeFrame) return
      this.resizeFrame = requestAnimationFrame(() => {
        this.resizeFrame = 0
        this.resize(false)
      })
    })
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
    this.overviewQueue.cancel()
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

  /** Shows the whole Mosaic fitted into the container, e.g. after the viewing area changed size. */
  fitWhole(): void {
    this.resize(true)
  }

  private resize(refit: boolean): void {
    if (this.destroyed) return
    const { clientWidth: w, clientHeight: h } = this.container
    if (w === 0 || h === 0) return
    this.app.renderer.resize(w, h)
    this.applyWorld(refit)
    this.updateDetail()
  }

  private replaceTexture(sprite: Sprite, texture: Texture, scaleMode?: 'nearest'): void {
    if (scaleMode) texture.source.scaleMode = scaleMode
    const old = sprite.texture
    sprite.texture = texture
    if (old !== Texture.EMPTY) old.destroy(true)
  }

  /**
   * One composite texture with every Cell at 16x24 px: filled with its Poster color at once, then
   * the Poster images are drawn in as they load, from the center of the Mosaic to the edges.
   */
  private drawOverview(data: MosaicData): Texture {
    const canvas = createCanvas(data.cols * OVERVIEW_W, data.rows * OVERVIEW_H)
    const ctx = canvas.getContext('2d')!
    const texture = Texture.from(canvas)
    const at = (cell: number) => [(cell % data.cols) * OVERVIEW_W, Math.floor(cell / data.cols) * OVERVIEW_H] as const
    data.posters.forEach((poster, cell) => {
      ctx.fillStyle = poster.color
      ctx.fillRect(...at(cell), OVERVIEW_W, OVERVIEW_H)
    })

    const cells = data.posters.map((_, cell) => cell)
    const world = worldSize(data.cols, data.rows)
    const loads: Promise<void>[] = []
    let loaded = 0
    for (const cell of nearestFirst(cells, data.cols, world.width / 2, world.height / 2)) {
      const poster = data.posters[cell]!
      const cached = this.thumbnails.get(poster.id)
      if (cached) {
        ctx.drawImage(cached, ...at(cell), OVERVIEW_W, OVERVIEW_H)
        continue
      }
      const load = this.overviewQueue.load(posterUrl(poster.poster, 'w92'), OVERVIEW_W, OVERVIEW_H, (bitmap) => {
        this.thumbnails.set(poster.id, bitmap)
        ctx.drawImage(bitmap, ...at(cell), OVERVIEW_W, OVERVIEW_H)
        loaded++
        this.scheduleOverviewUpload()
      })
      loads.push(load)
    }
    if (import.meta.env.DEV) {
      const start = performance.now()
      void Promise.all(loads).then(() => {
        if (this.data !== data) return
        const ms = Math.round(performance.now() - start)
        console.debug(`[mosaic] overview filled: ${ms} ms, ${loaded}/${loads.length} images loaded, ${cells.length - loads.length} from the session cache`)
      })
    }
    return texture
  }

  /** Uploads the current overview canvas to the GPU at most once per `OVERVIEW_UPLOAD_MS`. */
  private scheduleOverviewUpload(): void {
    if (this.overviewUpload) return
    this.overviewUpload = window.setTimeout(() => {
      this.overviewUpload = 0
      if (!this.destroyed) this.overview.texture.source.update()
    }, OVERVIEW_UPLOAD_MS)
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

  private clearDetail(): void {
    this.detailQueue.cancel()
    for (const sprite of this.sprites.values()) sprite.destroy()
    this.sprites.clear()
    for (const level of ['detail', 'closeup'] as const) {
      this.caches[level].clear()
      this.pending[level].clear()
    }
    this.visible = new Set()
    this.level = 'overview'
    this.logTextures()
  }

  /**
   * Detail level: Posters of visible Cells as `w185` images once a Cell is wide enough on screen,
   * and as `w342` close up. While an image loads, the overview or the `w185` image stays visible.
   */
  private updateDetail(): void {
    const data = this.data
    if (!data || this.destroyed) return
    const bounds = this.viewport.getVisibleBounds()
    const range = visibleCells(bounds.left, bounds.top, bounds.right, bounds.bottom, data.cols, data.rows)
    const count = range ? (range.i1 - range.i0 + 1) * (range.j1 - range.j0 + 1) : 0
    const level = detailLevel(CELL_W * this.viewport.scale.x, window.devicePixelRatio || 1, count)

    const visible: number[] = []
    if (range && level !== 'overview') {
      for (let j = range.j0; j <= range.j1; j++) {
        for (let i = range.i0; i <= range.i1; i++) visible.push(j * data.cols + i)
      }
    }
    this.level = level
    this.visible = new Set(visible)
    for (const [cell, sprite] of this.sprites) {
      if (!this.visible.has(cell)) {
        sprite.destroy()
        this.sprites.delete(cell)
      }
    }
    if (level === 'overview') return

    const centerX = (bounds.left + bounds.right) / 2
    const centerY = (bounds.top + bounds.bottom) / 2
    for (const cell of nearestFirst(visible, data.cols, centerX, centerY)) {
      // Touching the visible textures keeps them the most recently used, so they are never evicted.
      const texture = this.caches[level].get(cell)
      this.showDetail(cell, texture ?? this.caches.detail.get(cell))
      if (!texture && !this.pending[level].has(cell)) this.requestDetail(data, cell, level)
    }
    this.logTextures()
  }

  private requestDetail(data: MosaicData, cell: number, level: 'detail' | 'closeup'): void {
    const { size, width, height } = LEVELS[level]
    this.pending[level].add(cell)
    const wanted = () => this.data === data && this.level === level && this.visible.has(cell)
    void this.detailQueue
      .load(
        posterUrl(data.posters[cell]!.poster, size),
        width,
        height,
        (bitmap) => {
          // Cache only images of the level on screen: a cache then evicts only textures that are
          // not shown, because the visible Cells always fit in it and are the most recently used.
          if (!wanted()) {
            bitmap.close()
            return
          }
          const texture = Texture.from(bitmap)
          this.caches[level].set(cell, texture)
          this.showDetail(cell, texture)
          this.logTextures()
        },
        wanted,
      )
      .finally(() => {
        if (this.data === data) this.pending[level].delete(cell)
      })
  }

  /** Shows `texture` over the overview in `cell`; without a texture the overview shows through. */
  private showDetail(cell: number, texture: Texture | undefined): void {
    if (!texture || !this.data) return
    let sprite = this.sprites.get(cell)
    if (!sprite) {
      sprite = new Sprite()
      sprite.position.set((cell % this.data.cols) * CELL_W, Math.floor(cell / this.data.cols) * CELL_H)
      this.detailLayer.addChild(sprite)
      this.sprites.set(cell, sprite)
    }
    sprite.texture = texture
    sprite.width = CELL_W
    sprite.height = CELL_H
  }

  private logTextures(): void {
    if (!import.meta.env.DEV) return
    const { detail, closeup } = this.caches
    const line = `detail ${detail.size}/${detail.capacity}, close-up ${closeup.size}/${closeup.capacity}`
    if (line === this.lastLoggedTextures) return
    this.lastLoggedTextures = line
    console.debug(`[mosaic] live textures: ${line}`)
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
      title: poster.title.ru,
      year: poster.year,
      poster: poster.poster,
      x,
      y,
      flipX: x > this.container.clientWidth - 280,
      flipY: y > this.container.clientHeight - 90,
    })
  }

  destroy(): void {
    if (this.destroyed) return
    this.destroyed = true
    this.overviewQueue.cancel()
    clearTimeout(this.overviewUpload)
    this.abort.abort()
    this.observer.disconnect()
    cancelAnimationFrame(this.resizeFrame)
    // Detail sprites share the cache textures: drop them first, then release the cache.
    this.clearDetail()
    for (const bitmap of this.thumbnails.values()) bitmap.close()
    this.thumbnails.clear()
    // The viewport leaves the stage when destroyed, so the overview and Tint textures go with it here.
    this.viewport.destroy({ children: true, texture: true, textureSource: true })
    this.app.destroy({ removeView: true }, { children: true, texture: true, textureSource: true })
  }
}

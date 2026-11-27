export type FormatId = '16:9' | '1:1' | '9:16'

export type FontId = 'russo-one' | 'rubik' | 'unbounded' | 'oswald'

/** CornerGradient colors in order: top-left, top-right, bottom-left, bottom-right. */
export type CornerColors = [string, string, string, string]

export type Background =
  | { kind: 'corner'; colors: CornerColors }
  | { kind: 'linear'; from: string; to: string; angle: number }

export interface Inscription {
  text: string
  color: string
  font: FontId
}

export interface Sketch {
  background: Background
  inscription: Inscription
}

export interface Settings {
  sketch: Sketch
  format: FormatId
  /** Mosaic width in Cells. */
  width: number
  /** Tint share, 0..0.5. */
  tint: number
}

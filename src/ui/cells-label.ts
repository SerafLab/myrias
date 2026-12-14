const CELL_PLURAL = new Intl.PluralRules('en')

/** Mosaic width as shown in the panel: «1 cell», «80 cells». */
export const cellsLabel = (count: number) => `${count} ${CELL_PLURAL.select(count) === 'one' ? 'cell' : 'cells'}`

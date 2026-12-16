import { SYSTEM_PHASES } from '@/data/diagrams/system-map'

/** Where everything sits in the system map, in its own units: the SVG scales them to its width. Five stages left to
 *  right, the loop from the last back to the first under them, and what they run on at the foot. */
const COLUMN = { y: 16, width: 168, gap: 26, left: 8, header: 40, pad: 8 }
const ITEM = { height: 54, gap: 10 }
const ITEM_COUNT = Math.max(...SYSTEM_PHASES.map((phase) => phase.items.length))
const COLUMN_HEIGHT = COLUMN.header + ITEM_COUNT * ITEM.height + (ITEM_COUNT - 1) * ITEM.gap + COLUMN.pad
const COLUMN_BOTTOM = COLUMN.y + COLUMN_HEIGHT
const columnLefts = SYSTEM_PHASES.map((_, index) => COLUMN.left + index * (COLUMN.width + COLUMN.gap))
const columnMids = columnLefts.map((left) => left + COLUMN.width / 2)
const ARROW_Y = COLUMN.y + COLUMN_HEIGHT / 2
const LOOP_Y = COLUMN_BOTTOM + 28
const FOUNDATION = { y: LOOP_Y + 66, height: 52 }

export const SYSTEM_MAP_LAYOUT = {
  width: COLUMN.left * 2 + SYSTEM_PHASES.length * COLUMN.width + (SYSTEM_PHASES.length - 1) * COLUMN.gap,
  height: FOUNDATION.y + FOUNDATION.height + 8,
  column: { ...COLUMN, height: COLUMN_HEIGHT },
  columnLefts,
  item: { x: COLUMN.pad, width: COLUMN.width - COLUMN.pad * 2, height: ITEM.height },
  /** Each item's top, the same in every column. */
  itemTops: Array.from(
    { length: ITEM_COUNT },
    (_, index) => COLUMN.y + COLUMN.header + index * (ITEM.height + ITEM.gap),
  ),
  /** From each stage to the next. */
  stagePaths: columnLefts.slice(1).map((left) => `M${left - COLUMN.gap + 2} ${ARROW_Y}H${left - 2}`),
  /** From the last stage, under the rest, back to the first. */
  loop: `M${columnMids.at(-1)} ${COLUMN_BOTTOM}V${LOOP_Y}H${columnMids[0]}V${COLUMN_BOTTOM + 2}`,
  loopLabel: { x: (columnMids[0]! + columnMids.at(-1)!) / 2, y: LOOP_Y + 20 },
  foundationLabelY: FOUNDATION.y - 14,
  foundation: { y: FOUNDATION.y, height: FOUNDATION.height },
}

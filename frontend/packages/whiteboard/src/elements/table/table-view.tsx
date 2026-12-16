import type { ElementViewProps } from '../../registry/element-definition'
import { colourOf, HAIRLINE, PAGE_GROUND } from '../shared/board-colours'
import { RichWords } from '../shared/rich-words'
import { WordsBox } from '../shared/words-box'
import { CELL_INSET, CELL_SIZE, type TableElement } from './table-element'
import { tableLayout } from './table-layout'
import { tableLook } from './table-look'
import { partOf } from './table-parts'

const RADIUS = 12

/** A table drawn: its header row in its colour's soft fill and ink, in bold, the rest on the page, hairline rules
 *  between rows and columns, a faint lift, and a cell's words hidden while they are typed. */
export function TableView({ element, editingPart }: ElementViewProps<TableElement>) {
  const { x, y, rows } = element
  const layout = tableLayout(element)
  const header = layout.rows[0]
  const colour = colourOf(element.color, element.tint)
  const clip = `table-${element.id}`
  return (
    <g transform={`translate(${x},${y})`}>
      <clipPath id={clip}>
        <rect width={layout.w} height={layout.h} rx={RADIUS} />
      </clipPath>
      <rect width={layout.w} height={layout.h} rx={RADIUS} fill={PAGE_GROUND} filter="url(#board-lift)" />
      <g clipPath={`url(#${clip})`}>
        {header && <rect width={layout.w} height={header.h} fill={colour.fill} />}
        {layout.rows.slice(1).map((row) => (
          <line key={`r${row.y}`} x1={0} x2={layout.w} y1={row.y} y2={row.y} stroke={HAIRLINE} />
        ))}
        {layout.columns.slice(1).map((column) => (
          <line key={`c${column.x}`} x1={column.x} x2={column.x} y1={0} y2={layout.h} stroke={HAIRLINE} />
        ))}
      </g>
      <rect width={layout.w} height={layout.h} rx={RADIUS} fill="none" stroke={colour.edge} />
      {rows.map((cells, row) =>
        cells.map((text, column) => {
          const [down, across] = [layout.rows[row], layout.columns[column]]
          if (!text || !down || !across || editingPart === partOf(row, column)) return null
          return (
            <WordsBox
              key={partOf(row, column)}
              box={{ x: across.x, y: down.y, w: across.w, h: down.h }}
              size={CELL_SIZE}
              color={tableLook(element, partOf(row, column)).ink}
              align="left"
              inset={CELL_INSET}
            >
              <RichWords text={row === 0 ? `**${text}**` : text} />
            </WordsBox>
          )
        }),
      )}
    </g>
  )
}

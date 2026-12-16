import { describe, expect, it } from 'vitest'
import { rowNumberCell } from '../row-number-cell'

function row() {
  const table = document.createElement('table')
  table.innerHTML =
    '<tbody><tr><td class="diff-line-num"><span data-line-new-num="4">4</span></td><td class="diff-line-content"><span id="code">x</span></td></tr></tbody>'
  return table
}

describe('rowNumberCell', () => {
  it('should find the number cell of the row a piece of code sits in', () => {
    const table = row()

    expect(rowNumberCell(table.querySelector('#code'))).toBe(table.querySelector('td.diff-line-num'))
  })

  it('should find nothing outside a row', () => {
    expect(rowNumberCell(document.createElement('div'))).toBeNull()
  })
})

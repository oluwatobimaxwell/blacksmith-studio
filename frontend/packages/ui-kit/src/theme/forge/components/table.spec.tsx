import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Table, Tbody, Td, Th, Thead, Tr } from '../../../atoms/table'
import { Classic, declarations, token } from './test-utils'

function People() {
  return (
    <Table>
      <Thead>
        <Tr>
          <Th>Developer</Th>
          <Th isNumeric>Tasks</Th>
        </Tr>
      </Thead>
      <Tbody>
        <Tr>
          <Td>Ada Obi</Td>
          <Td isNumeric>12</Td>
        </Tr>
      </Tbody>
    </Table>
  )
}

describe('forge Table', () => {
  it('should label columns in mono uppercase 11px faint ink at .08em', () => {
    render(<People />)
    expect(declarations(screen.getByText('Developer'))).toMatchObject({
      'font-family': token('fonts', 'mono'),
      'font-size': '11px',
      'text-transform': 'uppercase',
      'letter-spacing': '0.08em',
      color: token('colors', 'ink.faint'),
    })
  })

  it('should set rows at 14px in muted ink on a hairline', () => {
    render(<People />)
    expect(declarations(screen.getByText('Ada Obi'))).toMatchObject({
      'font-size': '14px',
      color: token('colors', 'ink.muted'),
      'border-bottom': '1px solid',
      'border-color': token('colors', 'border.subtle'),
    })
  })

  it('should set numbers in mono at full ink', () => {
    render(<People />)
    expect(declarations(screen.getByText('12'), '[data-is-numeric=true]')).toMatchObject({
      'font-family': token('fonts', 'mono'),
      color: token('colors', 'ink'),
    })
  })

  it('should keep the classic column label', () => {
    render(
      <Classic>
        <People />
      </Classic>,
    )
    const css = declarations(screen.getByText('Developer'))
    expect(css['font-size']).toBe(token('fontSizes', 'xs'))
    expect(css.color).not.toBe(token('colors', 'ink.faint'))
  })
})

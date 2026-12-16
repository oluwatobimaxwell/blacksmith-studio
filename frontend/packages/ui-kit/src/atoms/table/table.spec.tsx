import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Table, Tbody, Td, Th, Thead, Tr } from './table'

const ROWS = [
  { id: 1, title: 'Add login', author: 'Tobi' },
  { id: 2, title: 'Refactor billing', author: 'Ada' },
]

function Harness() {
  return (
    <Table>
      <Thead>
        <Tr>
          <Th>Title</Th>
          <Th>Author</Th>
        </Tr>
      </Thead>
      <Tbody>
        {ROWS.map((row) => (
          <Tr key={row.id}>
            <Td>{row.title}</Td>
            <Td>{row.author}</Td>
          </Tr>
        ))}
      </Tbody>
    </Table>
  )
}

describe('Table', () => {
  it('should render the table with role="table"', () => {
    render(<Harness />)
    expect(screen.getByRole('table')).toBeInTheDocument()
  })

  it('should render column headers', () => {
    render(<Harness />)
    expect(screen.getByRole('columnheader', { name: 'Title' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Author' })).toBeInTheDocument()
  })

  it('should render every body row', () => {
    render(<Harness />)
    expect(screen.getByRole('row', { name: /Add login/ })).toBeInTheDocument()
    expect(screen.getByRole('row', { name: /Refactor billing/ })).toBeInTheDocument()
  })

  it('should render cell text content', () => {
    render(<Harness />)
    expect(screen.getByText('Add login')).toBeInTheDocument()
    expect(screen.getByText('Tobi')).toBeInTheDocument()
  })

  it('should match snapshot', () => {
    const { container } = render(<Harness />)
    expect(container.firstChild).toMatchSnapshot()
  })
})

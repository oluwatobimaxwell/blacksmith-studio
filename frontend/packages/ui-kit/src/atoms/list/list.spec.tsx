import { describe, expect, it } from 'vitest'
import { Check } from 'lucide-react'
import { render, screen } from '@blacksmith/test-utils'
import { List, ListIcon, ListItem, OrderedList, UnorderedList } from './list'

describe('List', () => {
  it('should render an unordered list with each item', () => {
    render(
      <UnorderedList>
        <ListItem>One</ListItem>
        <ListItem>Two</ListItem>
      </UnorderedList>,
    )
    expect(screen.getByRole('list')).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })

  it('should render an ordered list', () => {
    const { container } = render(
      <OrderedList>
        <ListItem>First</ListItem>
        <ListItem>Second</ListItem>
      </OrderedList>,
    )
    expect(container.querySelector('ol')).toBeInTheDocument()
  })

  it('should render plain List with items', () => {
    render(
      <List>
        <ListItem>A</ListItem>
        <ListItem>B</ListItem>
      </List>,
    )
    expect(screen.getByText('A')).toBeInTheDocument()
    expect(screen.getByText('B')).toBeInTheDocument()
  })

  it('should render a ListIcon next to a ListItem', () => {
    const { container } = render(
      <List>
        <ListItem>
          <ListIcon as={Check} data-testid="check" />
          With icon
        </ListItem>
      </List>,
    )
    expect(container.querySelector('svg')).toBeInTheDocument()
  })

  it('should match snapshot', () => {
    const { container } = render(
      <UnorderedList>
        <ListItem>Snap</ListItem>
      </UnorderedList>,
    )
    expect(container.firstChild).toMatchSnapshot()
  })
})

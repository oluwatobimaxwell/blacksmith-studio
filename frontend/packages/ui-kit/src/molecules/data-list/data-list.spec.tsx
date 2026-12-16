/**
 * The loading half of `DataList`.
 *
 * A flat block is the right default and the wrong answer for a list
 * whose rows have a shape worth standing in for, so callers can draw
 * their own. What is worth holding is that the default is untouched
 * and that a caller who opts in gets theirs instead of both.
 */
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { DataList } from './data-list'

const renderRow = (item: string) => <span>{item}</span>

describe('DataList loading', () => {
  it('should draw plain blocks when nobody asks for anything else', () => {
    const { container } = render(<DataList items={[]} renderItem={renderRow} isLoading skeletonCount={3} />)

    expect(screen.queryByTestId('row-skeleton')).not.toBeInTheDocument()
    expect(container.querySelectorAll('.chakra-skeleton')).toHaveLength(3)
  })

  it('should draw the caller their own skeleton, one per row', () => {
    render(
      <DataList
        items={[]}
        renderItem={renderRow}
        isLoading
        skeletonCount={2}
        renderSkeleton={() => <div data-testid="row-skeleton" />}
      />,
    )

    expect(screen.getAllByTestId('row-skeleton')).toHaveLength(2)
  })

  it('should stop once the rows arrive', () => {
    render(
      <DataList
        items={['one']}
        renderItem={renderRow}
        isLoading
        renderSkeleton={() => <div data-testid="row-skeleton" />}
      />,
    )

    expect(screen.queryByTestId('row-skeleton')).not.toBeInTheDocument()
    expect(screen.getByText('one')).toBeInTheDocument()
  })
})

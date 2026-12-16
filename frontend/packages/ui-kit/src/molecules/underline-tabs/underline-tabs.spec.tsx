import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import { UnderlineTabs, type UnderlineTab } from './underline-tabs'

type Key = 'comments' | 'activity'

const TABS: UnderlineTab<Key>[] = [
  { value: 'comments', label: 'Comments 2', icon: <span />, ariaLabel: 'Comments' },
  { value: 'activity', label: 'Activity 3', icon: <span />, ariaLabel: 'Activity' },
]

describe('UnderlineTabs', () => {
  it('should mark the chosen tab as selected', () => {
    render(<UnderlineTabs tabs={TABS} value="activity" onChange={vi.fn()} ariaLabel="Discussion" />)

    expect(screen.getByRole('tablist', { name: 'Discussion' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Activity' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: 'Comments' })).toHaveAttribute('aria-selected', 'false')
  })

  it('should report the tab that was pressed', async () => {
    const onChange = vi.fn()
    const { user } = render(<UnderlineTabs tabs={TABS} value="comments" onChange={onChange} ariaLabel="Discussion" />)

    await user.click(screen.getByRole('tab', { name: 'Activity' }))

    expect(onChange).toHaveBeenCalledWith('activity')
  })
})

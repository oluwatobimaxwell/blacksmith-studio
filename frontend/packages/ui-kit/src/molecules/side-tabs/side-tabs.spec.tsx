import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import type { UnderlineTab } from '../underline-tabs'
import { SideTabs } from './side-tabs'

type Key = 'general' | 'danger'

const TABS: UnderlineTab<Key>[] = [
  { value: 'general', label: 'General' },
  { value: 'danger', label: 'Danger zone' },
]

describe('SideTabs', () => {
  it('should mark the open section and show what it holds', () => {
    render(
      <SideTabs tabs={TABS} value="general" onChange={vi.fn()} ariaLabel="Settings">
        Name and branch
      </SideTabs>,
    )

    expect(screen.getByRole('tab', { name: 'General' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: 'Danger zone' })).toHaveAttribute('aria-selected', 'false')
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Name and branch')
  })

  it('should report the section that was picked', async () => {
    const onChange = vi.fn()
    const { user } = render(
      <SideTabs tabs={TABS} value="general" onChange={onChange} ariaLabel="Settings">
        Name and branch
      </SideTabs>,
    )

    await user.click(screen.getByRole('tab', { name: 'Danger zone' }))

    expect(onChange).toHaveBeenCalledWith('danger')
  })
})

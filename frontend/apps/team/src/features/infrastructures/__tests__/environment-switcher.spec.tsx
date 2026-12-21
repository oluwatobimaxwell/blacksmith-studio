import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { EnvironmentSwitcher } from '@/features/infrastructures'

describe('EnvironmentSwitcher', () => {
  it.each([true, false])('should open and switch (filter: %s)', async (isFilter) => {
    const onSelect = vi.fn()
    const items = [
      { id: 'a', label: 'Production' },
      { id: 'b', label: 'Staging' },
    ]
    const { user } = render(
      <EnvironmentSwitcher
        current={items[0]!}
        face={{ label: 'Live', dot: 'success' } as never}
        items={items}
        onSelect={onSelect}
        onAdd={null}
        isFilter={isFilter}
      />,
    )
    await user.click(screen.getByRole('button', { name: /Production/ }))
    await user.click(await screen.findByText('Staging'))
    expect(onSelect).toHaveBeenCalledWith('b')
  })
})

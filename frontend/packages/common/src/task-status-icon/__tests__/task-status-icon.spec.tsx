import { describe, expect, it } from 'vitest'
import { render } from '@blacksmith/test-utils'
import { TASK_STATUS_ORDER } from '../../utils/task-meta'
import { TASK_STATUS_ICONS } from '../task-status-icons'
import { TaskStatusIcon } from '../task-status-icon'

describe('TaskStatusIcon', () => {
  it('should give every status a distinct shape', () => {
    const shapes = Object.values(TASK_STATUS_ICONS)

    expect(new Set(shapes).size).toBe(shapes.length)
    for (const status of [...TASK_STATUS_ORDER, 'walkthrough' as const]) {
      expect(TASK_STATUS_ICONS[status]).toBeDefined()
    }
  })

  it('should stay out of the accessible name', () => {
    const { container } = render(<TaskStatusIcon status="blocked" />)

    const icon = container.querySelector('[data-status-icon="blocked"]')
    expect(icon).toHaveAttribute('aria-hidden')
    expect(icon?.querySelector('svg')).toBeInTheDocument()
  })
})

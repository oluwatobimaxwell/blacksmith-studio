import { describe, expect, it } from 'vitest'
import type { Project } from '@blacksmith/api'
import { toSwitcherItem } from '../project-item'

const project = { id: 'p1', name: 'Atlas' } as Project

describe('toSwitcherItem', () => {
  it('should show a dot for a project that has a standing', () => {
    expect(toSwitcherItem(project, 'danger').trailing).toBeTruthy()
  })

  it('should show no dot for a project with nothing to say', () => {
    expect(toSwitcherItem(project).trailing).toBeUndefined()
  })
})

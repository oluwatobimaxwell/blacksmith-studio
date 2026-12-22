import { describe, expect, it, vi } from 'vitest'
import type { WorkProject } from '@blacksmith/api'
import { projectRowEnd } from '../project-row-end'

vi.mock('../environment-standing', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../environment-standing')>()),
  environmentStanding: (environment: { reading: unknown }) => environment.reading,
}))

const NO_PRS = { approved: 0, changes: 0, review: 0, draft: 0 }

function project(environments: { name: string; reading: { standing: string; label: string } }[], open = 0) {
  return {
    environments,
    pull_requests: { ...NO_PRS, review: open },
  } as unknown as Pick<WorkProject, 'environments' | 'pull_requests'>
}

describe('projectRowEnd', () => {
  it('should say the worst environment while one is down or needs a look', () => {
    const end = projectRowEnd(
      project(
        [
          { name: 'Staging', reading: { standing: 'attention', label: 'Out of date' } },
          { name: 'Production', reading: { standing: 'down', label: 'Down' } },
        ],
        3,
      ),
    )
    expect(end).toEqual({ text: 'Production: Down', color: 'danger' })
  })

  it('should say the open pull requests while every environment is fine', () => {
    const end = projectRowEnd(project([{ name: 'Production', reading: { standing: 'up', label: 'Live' } }], 2))
    expect(end).toEqual({ text: '2 open pull requests', color: 'ink.muted' })
  })

  it('should say nothing for a project that is fine and quiet', () => {
    expect(projectRowEnd(project([]))).toBeNull()
  })
})

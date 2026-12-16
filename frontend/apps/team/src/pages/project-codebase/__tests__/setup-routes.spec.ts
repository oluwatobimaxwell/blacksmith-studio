/**
 * Which ways of running the project are offered at all.
 */
import { describe, expect, it } from 'vitest'
import { isScaffold, setupRoutes } from '../utils/setup'

const REPO = 'octocat/clinic'

describe('setupRoutes', () => {
  it('should offer the CLI first and the long way beside it', () => {
    const routes = setupRoutes(REPO, JSON.stringify({ type: 'fullstack' }))

    expect(routes.map((r) => r.id)).toEqual(['cli', 'manual'])
  })

  it('should start both routes in the same place', () => {
    const [cli, manual] = setupRoutes(REPO, JSON.stringify({ type: 'backend' }))

    expect(cli?.steps[0]?.commands).toBe('git clone https://github.com/octocat/clinic.git\ncd clinic')
    expect(manual?.steps[0]).toEqual(cli?.steps[0])
  })

  it('should stop at the clone for a repository somebody brought', () => {
    // No config means no CLI, and `blacksmith setup` on a repository
    // that is not one would simply fail.
    const routes = setupRoutes(REPO, null)

    expect(routes).toHaveLength(1)
    expect(routes[0]?.steps).toHaveLength(1)
    expect(isScaffold(null)).toBe(false)
  })

  it('should stop at the clone rather than read half a broken config', () => {
    expect(setupRoutes(REPO, '{ "type": "fullst')).toHaveLength(1)
    expect(isScaffold('{ "type": "fullst')).toBe(false)
  })

  it('should treat a config with no type as fullstack, like the CLI does', () => {
    const [cli] = setupRoutes(REPO, JSON.stringify({}))

    expect(cli?.steps.at(-1)?.urls).toEqual(['http://localhost:5173', 'http://localhost:8000'])
  })

  it('should read the backend out of the config', () => {
    const [, manual] = setupRoutes(
      REPO,
      JSON.stringify({
        type: 'fullstack',
        backend: { port: 8000, framework: 'express' },
      }),
    )

    expect(manual?.steps[1]?.commands).toContain('npx prisma generate')
  })

  it('should treat a config with no framework as Django, like the CLI does', () => {
    // The key did not exist before CLI 0.1.14, so every repository
    // scaffolded until then says nothing here and has Django on disk.
    const [, manual] = setupRoutes(REPO, JSON.stringify({ type: 'backend' }))

    expect(manual?.steps[1]?.commands).toContain('python manage.py migrate')
  })
})

/**
 * What the project is written in, off its own config.
 *
 * The thing worth pinning is the absence: a half the project does not
 * have must not be named, because the tree beside this panel will not
 * have a folder for it.
 */
import { describe, expect, it } from 'vitest'
import { projectStack } from '../utils/setup/stack'
import type { ProjectShape } from '../utils/setup/types'

function shape(over: Partial<ProjectShape> = {}): ProjectShape {
  return {
    type: 'fullstack',
    backend: 'django',
    frontend: 'react',
    backendPort: 8000,
    frontendPort: 5173,
    ...over,
  }
}

describe('projectStack', () => {
  it('should name both halves of a fullstack project', () => {
    expect(projectStack(shape()).map((half) => half.name)).toEqual(['Django', 'React'])
  })

  it('should name only the half that exists', () => {
    expect(projectStack(shape({ type: 'backend' })).map((h) => h.name)).toEqual(['Django'])
    expect(projectStack(shape({ type: 'frontend' })).map((h) => h.name)).toEqual(['React'])
  })

  it('should name the backend that is actually in the repository', () => {
    const [backend] = projectStack(shape({ backend: 'express' }))

    expect(backend?.name).toBe('Express')
    expect(backend?.detail).toMatch(/prisma/i)
    expect(backend?.detail).not.toMatch(/django/i)
  })

  it('should not describe a backend on a project with none', () => {
    // The framework is recorded whatever the shape, so a
    // frontend-only project still carries `django` in its config.
    // Reading it off the row rather than off the shape is how React
    // ends up described as having a Django half.
    const halves = projectStack(shape({ type: 'frontend' }))

    expect(halves.map((half) => half.detail).join(' ')).not.toMatch(/django|prisma/i)
  })

  it('should name a FastAPI backend as FastAPI', () => {
    expect(projectStack(shape({ backend: 'fastapi' }))[0]?.name).toBe('FastAPI')
  })

  it('should name a Spring backend as Spring Boot', () => {
    expect(projectStack(shape({ backend: 'spring' }))[0]?.name).toBe('Spring Boot')
  })

  it('should name a Vue frontend as Vue 3', () => {
    expect(projectStack(shape({ frontend: 'vue' }))[1]?.name).toBe('Vue 3')
  })
})

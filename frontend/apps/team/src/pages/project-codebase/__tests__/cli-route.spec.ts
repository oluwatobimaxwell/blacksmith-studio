/**
 * The short way into a Blacksmith project.
 *
 * Every project we scaffold is a CLI project, so the answer is
 * `setup` then `dev` whatever the project is. What varies is what
 * those commands do and where they land, which is the part worth
 * pinning.
 */
import { describe, expect, it } from 'vitest'
import { cliRoute } from '../utils/setup/cli-route'
import type { ProjectShape, SetupStep } from '../utils/setup/types'

const CLONE: SetupStep = { title: 'Get the code', commands: 'git clone x' }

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

function steps(over: Partial<ProjectShape> = {}) {
  return cliRoute(CLONE, shape(over)).steps
}

describe('cliRoute', () => {
  it('should hand every project type the same two commands', () => {
    for (const type of ['fullstack', 'backend', 'frontend'] as const) {
      const commands = steps({ type })
        .map((s) => s.commands)
        .join('\n')

      expect(commands).toContain('npm install -g blacksmith-cli')
      expect(commands).toContain('blacksmith setup')
      expect(commands).toContain('blacksmith dev')
    }
  })

  it('should leave the runtimes to the block that owns them', () => {
    // `runtimeRequirements` carries Node and Python now, above both
    // routes, with a version and a command each. Saying it here too
    // said it twice on one route and not at all on the other.
    const detail = steps()
      .map((step) => step.detail ?? '')
      .join(' ')

    expect(detail).not.toMatch(/node 20/i)
    expect(detail).not.toMatch(/python 3\b/i)
  })

  it('should name both addresses a fullstack dev server serves', () => {
    // `blacksmith dev` runs Django and Vite. Naming only one leaves
    // somebody guessing where the other went.
    const start = steps({ backendPort: 9000, frontendPort: 4000 }).at(-1)

    expect(start?.urls).toEqual(['http://localhost:4000', 'http://localhost:9000'])
  })

  it('should name only the one address a single-sided project serves', () => {
    expect(steps({ type: 'backend', backendPort: 9000 }).at(-1)?.urls).toEqual(['http://localhost:9000'])
    expect(steps({ type: 'frontend', frontendPort: 4000 }).at(-1)?.urls).toEqual(['http://localhost:4000'])
  })

  it('should say what the two commands do for this project', () => {
    expect(steps().at(-2)?.detail).toMatch(/virtual environment/i)
    expect(steps().at(-1)?.detail).toMatch(/serializer/i)
    expect(steps({ type: 'frontend' }).at(-2)?.detail).not.toMatch(/virtual environment/i)
  })

  it('should describe the backend that is actually in the repo', () => {
    const express = steps({ backend: 'express' })

    expect(express.at(-2)?.detail).toMatch(/prisma/i)
    expect(express.at(-2)?.detail).not.toMatch(/virtual environment/i)
    expect(express.at(-1)?.detail).toMatch(/express/i)
    expect(express.at(-1)?.detail).not.toMatch(/django/i)
  })

  it('should set a FastAPI project up with the CLI, migrations and all', () => {
    const setup = steps({ backend: 'fastapi' })[2]

    expect(setup?.commands).toBe('blacksmith setup')
    expect(setup?.detail).toContain('migrations')
  })

  it('should warn that a Spring project downloads Gradle on its first setup', () => {
    const setup = steps({ backend: 'spring' })[2]

    expect(setup?.commands).toBe('blacksmith setup')
    expect(setup?.detail).toContain('Gradle')
  })

  it('should name Spring Boot as what blacksmith dev starts', () => {
    expect(steps({ backend: 'spring' })[3]?.detail).toContain('Spring Boot and Vite')
    expect(steps({ type: 'backend', backend: 'spring' })[3]?.detail).toContain('Flyway')
  })

  it('should name FastAPI as what blacksmith dev starts', () => {
    expect(steps({ backend: 'fastapi' })[3]?.detail).toContain('FastAPI and Vite')
    expect(steps({ type: 'backend', backend: 'fastapi' })[3]?.detail).toBe('The FastAPI server, reloading on change.')
  })
})

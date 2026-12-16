/**
 * The long way, kept beside the CLI.
 *
 * The CLI is a global npm install and plenty of people will not add
 * one to their machine to read a project, so the same work is written
 * out. Where the commands run is the part that has to be right: a
 * fullstack project keeps Django in `backend/`, but a backend-only
 * project has `manage.py` at its root.
 */
import { describe, expect, it } from 'vitest'
import { manualRoute } from '../utils/setup/manual-route'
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

function commands(over: Partial<ProjectShape> = {}): string {
  return manualRoute(CLONE, shape(over))
    .steps.map((s) => s.commands)
    .join('\n')
}

describe('manualRoute', () => {
  it('should give a fullstack project both halves, and say to use two terminals', () => {
    const route = manualRoute(CLONE, shape())

    expect(route.steps.map((s) => s.title)).toEqual(['Get the code', 'Run the backend', 'Run the frontend'])
    expect(route.steps.at(-1)?.detail).toMatch(/second terminal/i)
  })

  it('should enter the folders that exist in a fullstack project', () => {
    expect(commands()).toContain('cd backend')
    expect(commands()).toContain('cd frontend')
  })

  it('should stay at the root for a project that has no such folders', () => {
    // A backend-only project has `manage.py` at its root and a
    // frontend-only one has `package.json` there. `cd backend` on
    // either is a first command that fails.
    expect(commands({ type: 'backend' })).not.toContain('cd backend')
    expect(commands({ type: 'backend' })).toContain('python manage.py migrate')
    expect(commands({ type: 'frontend' })).not.toContain('cd frontend')
    expect(commands({ type: 'frontend' })).toContain('npm run dev')
  })

  it('should give a single-sided project only its own half', () => {
    expect(manualRoute(CLONE, shape({ type: 'backend' })).steps).toHaveLength(2)
    expect(commands({ type: 'backend' })).not.toContain('npm install')
    expect(commands({ type: 'frontend' })).not.toContain('python')
  })

  it('should use the ports the project actually uses', () => {
    const route = manualRoute(CLONE, shape({ backendPort: 9000, frontendPort: 4000 }))

    expect(route.steps[1]?.urls).toEqual(['http://localhost:9000'])
    expect(route.steps[2]?.urls).toEqual(['http://localhost:4000'])
  })

  it('should run the backend the way that backend is run', () => {
    // The same step, and not one command of it in common: Prisma
    // generates a client and applies migrations where Django makes a
    // virtualenv and runs `manage.py`. Handing one the other's
    // commands is instructions that fail on the first line.
    const express = commands({ backend: 'express' })

    expect(express).toContain('npx prisma generate')
    expect(express).toContain('npx prisma migrate deploy')
    expect(express).not.toContain('manage.py')
    expect(express).not.toContain('python -m venv venv')
  })

  it('should migrate a FastAPI backend with Alembic, then run it with uvicorn', () => {
    const all = commands({ backend: 'fastapi' })

    expect(all).toContain('pip install -r requirements.txt')
    expect(all).toContain('python -m alembic upgrade head')
    expect(all).toContain('uvicorn app.main:app --reload --port 8000')
    expect(all).not.toContain('manage.py')
  })

  it('should run a Spring backend with the Gradle wrapper, on its own port', () => {
    const all = commands({ backend: 'spring', backendPort: 8001 })

    expect(all).toContain('cp .env.example .env')
    expect(all).toContain('SERVER_PORT=8001 ./gradlew bootRun')
    expect(all).not.toContain('pip install')
  })
})

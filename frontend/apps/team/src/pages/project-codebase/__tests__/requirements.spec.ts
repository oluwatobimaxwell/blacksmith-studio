/**
 * What has to be on the machine before any of the steps work.
 *
 * Two things matter here and neither is the wording. A runtime the
 * project does not use must not be asked for — an Express project
 * told to install Python sends somebody after a language their
 * repository never mentions. And every platform must have a command,
 * because a picker with an empty segment is worse than no picker.
 */
import { describe, expect, it } from 'vitest'
import { PLATFORM_LABELS, platformFor, runtimeRequirements } from '../utils/setup/requirements'
import type { Platform, ProjectShape } from '../utils/setup/types'

const PLATFORMS: Platform[] = ['mac', 'windows', 'linux']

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

function ids(over: Partial<ProjectShape> = {}) {
  return runtimeRequirements(shape(over)).map((need) => need.id)
}

describe('runtimeRequirements', () => {
  it('should ask for Node on every shape', () => {
    // Including the one with no JavaScript in it: the CLI is an npm
    // package, so a Django-only project still needs Node to run
    // `blacksmith setup`.
    for (const type of ['fullstack', 'backend', 'frontend'] as const) {
      expect(ids({ type })).toContain('node')
    }
  })

  it('should ask for Python only where the backend is Django', () => {
    expect(ids()).toEqual(['node', 'python'])
    expect(ids({ type: 'backend' })).toEqual(['node', 'python'])
    expect(ids({ backend: 'express' })).toEqual(['node'])
    expect(ids({ type: 'frontend' })).toEqual(['node'])
    // A frontend-only project carries a framework in its config
    // whatever it is, because the column is written on every row.
    expect(ids({ type: 'frontend', backend: 'django' })).toEqual(['node'])
  })

  it('should name the floors the CLI actually writes against', () => {
    const [node, python] = runtimeRequirements(shape())

    expect(node?.version).toBe('20 or newer')
    expect(python?.version).toBe('3.10 or newer')
  })

  it('should say why this project in particular wants it', () => {
    expect(runtimeRequirements(shape({ backend: 'express' }))[0]?.why).toMatch(/api/i)
    // Django and React: the API is not on Node, Vite is.
    expect(runtimeRequirements(shape())[0]?.why).toMatch(/vite runs on it/i)
    // Django alone: nothing of theirs runs on it, and saying so is
    // the difference between a strange ask and an explained one.
    expect(runtimeRequirements(shape({ type: 'backend' }))[0]?.why).toMatch(/npm package/i)
  })

  it('should carry a command for every machine the picker offers', () => {
    for (const need of runtimeRequirements(shape())) {
      for (const platform of PLATFORMS) {
        expect(need.install[platform]).toBeTruthy()
      }
      expect(need.check).toBeTruthy()
      expect(need.url).toMatch(/^https:\/\//)
    }
  })

  it('should install a Python that can make a virtual environment', () => {
    // `python -m venv` is the first command of the long way on
    // Debian and Ubuntu, and it fails on a machine that has Python
    // but not `python3-venv`.
    const python = runtimeRequirements(shape())[1]

    expect(python?.install.linux).toContain('python3-venv')
  })
})

describe('platformFor', () => {
  it('should open on the machine they appear to be reading from', () => {
    expect(platformFor('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)')).toBe('mac')
    expect(platformFor('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe('windows')
    expect(platformFor('Mozilla/5.0 (X11; Linux x86_64)')).toBe('linux')
  })

  it('should still answer for a machine it cannot place', () => {
    expect(PLATFORMS).toContain(platformFor(''))
  })

  it('should label every platform it offers', () => {
    for (const platform of PLATFORMS) {
      expect(PLATFORM_LABELS[platform]).toBeTruthy()
    }
  })

  it('should ask a FastAPI project for Python, and say why', () => {
    const python = runtimeRequirements(shape({ backend: 'fastapi' })).find((need) => need.id === 'python')

    expect(python?.why).toContain('FastAPI')
  })

  it('should ask a Spring project for Java 17, and not for Python', () => {
    const needs = runtimeRequirements(shape({ backend: 'spring' }))

    expect(needs.find((need) => need.id === 'java')?.version).toBe('17 or newer')
    expect(needs.some((need) => need.id === 'python')).toBe(false)
  })

  it('should not ask a frontend alone for Java', () => {
    expect(runtimeRequirements(shape({ type: 'frontend', backend: 'spring' })).some((need) => need.id === 'java')).toBe(
      false,
    )
  })

  it('should ask a Vue frontend for the newer Node it needs', () => {
    const node = (frontend: 'react' | 'vue') =>
      runtimeRequirements(shape({ frontend })).find((need) => need.id === 'node')?.version

    expect(node('vue')).toBe('20.19 or newer, or 22.12 or newer')
    expect(node('react')).toBe('20 or newer')
  })
})

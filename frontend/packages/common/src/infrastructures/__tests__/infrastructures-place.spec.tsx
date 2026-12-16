import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@blacksmith/test-utils'
import { EnvironmentMissing } from '../components/environment-missing'
import { PlaceLink } from '../../place'
import { InfrastructuresScope } from '../components/infrastructures-scope'
import type { InfrastructuresSectionModel } from '../hooks/use-infrastructures-section'
import { environmentPlace } from '../utils/environment-sections'
import { infrastructurePageAt, INFRASTRUCTURE_PAGES } from '../utils/infrastructure-pages'

function inPlace(go = vi.fn()) {
  return { place: { pathname: '/infra/env-1/overview', go, inPlace: true } } as unknown as InfrastructuresSectionModel
}

describe('environmentPlace', () => {
  it('should read the environment, its page and the item open under the section', () => {
    expect(environmentPlace('/infra/env-1/servers/srv-2', '/infra')).toEqual({
      environmentId: 'env-1',
      segment: 'servers',
      itemId: 'srv-2',
    })
    expect(environmentPlace('/infra', '/infra')).toEqual({ environmentId: '', segment: '', itemId: '' })
  })
})

describe('infrastructurePageAt', () => {
  it('should open a deploy or a server under its own page, and nothing at an address with no page', () => {
    const deployments = INFRASTRUCTURE_PAGES.find((each) => each.segment === 'deployments')
    expect(infrastructurePageAt('deployments', '')).toBe(deployments?.page)
    expect(infrastructurePageAt('deployments', 'dep-1')).toBe(deployments?.item?.page)
    expect(infrastructurePageAt('variables', 'var-1')).toBeNull()
    expect(infrastructurePageAt('nowhere', '')).toBeNull()
  })
})

describe('PlaceLink in the section', () => {
  it('should move a section kept in place on a plain click, its address still on the link', () => {
    const go = vi.fn()
    render(
      <InfrastructuresScope section={inPlace(go)}>
        <PlaceLink to="/infra/env-1/deployments">Deployments</PlaceLink>
      </InfrastructuresScope>,
    )

    const link = screen.getByRole('link', { name: 'Deployments' })
    fireEvent.click(link)

    expect(go).toHaveBeenCalledWith('/infra/env-1/deployments')
    expect(link).toHaveAttribute('href', '/infra/env-1/deployments')
  })

  it('should leave a click with a key held to the browser, to open the page in a new tab', () => {
    const go = vi.fn()
    render(
      <InfrastructuresScope section={inPlace(go)}>
        <PlaceLink to="/infra/env-1/deployments">Deployments</PlaceLink>
      </InfrastructuresScope>,
    )

    fireEvent.click(screen.getByRole('link', { name: 'Deployments' }), { metaKey: true })

    expect(go).not.toHaveBeenCalled()
  })
})

describe('EnvironmentMissing', () => {
  it('should open the start of the section in place of an environment the project no longer has', () => {
    const go = vi.fn()
    const section = {
      environments: [{ id: 'env-1' }],
      hrefs: { section: '/infra' },
      place: { pathname: '/infra/gone/settings', go, inPlace: true },
    } as unknown as InfrastructuresSectionModel
    render(
      <InfrastructuresScope section={section}>
        <EnvironmentMissing />
      </InfrastructuresScope>,
    )

    expect(go).toHaveBeenCalledWith('/infra', { replace: true })
  })
})

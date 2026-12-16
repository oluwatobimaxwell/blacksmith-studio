import {
  environmentPlace,
  environmentSectionHref,
  SERVERS_SEGMENT,
  useServersSummary,
  type InfrastructuresSectionModel,
} from '@blacksmith/common/infrastructures'
import { placeLink, type Place } from '@blacksmith/common/place'
import { environmentFace, environmentSectionGroups, toSwitcherItem } from '../utils'

/** The Infrastructures sidebar, wherever the section is open: the environment its place opens (else the first) in a
 *  switcher, its pages, and the servers it runs on, each opening where the section is. None for a project with no
 *  environment, whose start adds the first. */
export function useEnvironmentSidebar(
  model: Pick<InfrastructuresSectionModel, 'environments' | 'hrefs' | 'setup'>,
  place: Place,
  onAdd: (() => void) | null,
) {
  const at = environmentPlace(place.pathname, model.hrefs.section)
  const current = model.environments.find((each) => each.id === at.environmentId) ?? model.environments[0] ?? null
  const servers = useServersSummary(model, current)
  if (!current) return null
  const here = model.hrefs.environment(current.id)
  const segment = at.segment || 'overview'
  const linkTo = (href: string) => placeLink(place, href)
  return {
    current: toSwitcherItem(current),
    face: environmentFace(current),
    items: model.environments.map(toSwitcherItem),
    onSwitch: (id: string) => place.go(environmentSectionHref(model.hrefs.environment(id), segment)),
    onAdd,
    sections: environmentSectionGroups(here, segment, current, linkTo),
    servers: {
      href: linkTo(environmentSectionHref(here, SERVERS_SEGMENT)),
      isActive: at.segment === SERVERS_SEGMENT,
      summary: servers,
    },
  }
}

export type EnvironmentSidebarModel = NonNullable<ReturnType<typeof useEnvironmentSidebar>>

import { useAddEnvironment } from './use-add-environment'
import { useInfrastructuresModel, type InfrastructuresHrefs } from './use-infrastructures-model'
import type { Place } from '../../place'

/** The project's Infrastructures section, for whatever holds it: what it reads, where it is open, whether a page head
 *  above it already names the open page, and adding an environment, which then opens. */
export function useInfrastructuresSection(
  projectId: string,
  hrefs: InfrastructuresHrefs,
  place: Place,
  { hasHead = false }: { hasHead?: boolean } = {},
) {
  return {
    ...useInfrastructuresModel(projectId, hrefs),
    place,
    hasHead,
    adding: useAddEnvironment(projectId, (environment) => place.go(hrefs.environment(environment.id))),
  }
}

export type InfrastructuresSectionModel = ReturnType<typeof useInfrastructuresSection>

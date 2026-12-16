import { useAddEnvironment } from './use-add-environment'
import { useInfrastructuresModel, type InfrastructuresHrefs } from './use-infrastructures-model'
import type { Place } from '../../place'

/** The project's Infrastructures section, for whatever holds it: what it reads, where it is open, and adding an
 *  environment, which then opens. */
export function useInfrastructuresSection(projectId: string, hrefs: InfrastructuresHrefs, place: Place) {
  return {
    ...useInfrastructuresModel(projectId, hrefs),
    place,
    adding: useAddEnvironment(projectId, (environment) => place.go(hrefs.environment(environment.id))),
  }
}

export type InfrastructuresSectionModel = ReturnType<typeof useInfrastructuresSection>

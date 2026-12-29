import { useMemo } from 'react'
import { environmentHref, type InfrastructuresHrefs } from '@blacksmith/common/infrastructures'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'

/** Where the project's Infrastructures section and each environment's page are. */
export function useInfrastructuresHrefs(): InfrastructuresHrefs {
  const p = useBuildPath()
  const section = p.build(Path.ProjectInfrastructures)
  return useMemo(() => ({ section, environment: (id: string) => environmentHref(section, id) }), [section])
}

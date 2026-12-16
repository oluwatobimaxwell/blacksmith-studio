import { useContext } from 'react'
import type { InfrastructuresSectionModel } from './use-infrastructures-section'
import { InfrastructuresScopeContext } from '../utils/infrastructures-scope-context'

/** The section one of its pages is open in. */
export function useInfrastructuresScope(): InfrastructuresSectionModel {
  const section = useContext(InfrastructuresScopeContext)
  if (!section) throw new Error('An Infrastructures page is open outside its InfrastructuresScope.')
  return section
}

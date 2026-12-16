import type { ReactNode } from 'react'
import { PlaceScope } from '../../place'
import type { InfrastructuresSectionModel } from '../hooks/use-infrastructures-section'
import { InfrastructuresScopeContext } from '../utils/infrastructures-scope-context'

/** Holds the section for the pages open in it, wherever it is mounted: the rail page or a studio tab; and its place,
 *  which its links and moves go through. */
export function InfrastructuresScope({
  section,
  children,
}: {
  section: InfrastructuresSectionModel
  children: ReactNode
}) {
  return (
    <InfrastructuresScopeContext.Provider value={section}>
      <PlaceScope place={section.place}>{children}</PlaceScope>
    </InfrastructuresScopeContext.Provider>
  )
}

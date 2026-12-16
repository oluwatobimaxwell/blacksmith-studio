import { createContext } from 'react'
import type { InfrastructuresSectionModel } from '../hooks/use-infrastructures-section'

/** The section its pages are open in; none outside it. */
export const InfrastructuresScopeContext = createContext<InfrastructuresSectionModel | null>(null)

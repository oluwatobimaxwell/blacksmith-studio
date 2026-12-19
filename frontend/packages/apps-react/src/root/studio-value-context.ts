import type { HostContext } from '@blacksmith/apps-sdk/screen'
import { createContext } from 'react'
import type { Studio } from './studio'

export interface StudioValue {
  studio: Studio
  context: HostContext
}

export const StudioValueContext = createContext<StudioValue | null>(null)

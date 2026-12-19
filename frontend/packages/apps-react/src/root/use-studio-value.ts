import { useContext } from 'react'
import { StudioValueContext, type StudioValue } from './studio-value-context'

/** What `renderApp` keeps for the screen; an app not mounted with it has none. */
export function useStudioValue(): StudioValue {
  const value = useContext(StudioValueContext)
  if (!value) throw new Error('useStudio() needs the app mounted with renderApp().')
  return value
}

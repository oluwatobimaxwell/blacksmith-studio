import { StudioScreen } from '@blacksmith/apps-sdk/screen'
import { useEffect, useState } from 'react'
import { StudioHooksOf } from '../hooks/studio-hooks'
import type { StudioValue } from './studio-value-context'

/** Connects the screen to Studio once, gives it its hooks, and follows where it is open; null until connected. */
export function useConnectedStudio(): StudioValue | null {
  const [value, setValue] = useState<StudioValue | null>(null)

  useEffect(() => {
    let screen: StudioScreen | null = null
    let stop: (() => unknown) | undefined
    void StudioScreen.connect().then((connected) => {
      screen = connected
      setValue({ studio: Object.assign(connected, StudioHooksOf.of(connected)), context: connected.context })
      stop = connected.onContextChange((context) => setValue((current) => current && { ...current, context }))
    })
    return () => {
      stop?.()
      screen?.close()
    }
  }, [])

  return value
}

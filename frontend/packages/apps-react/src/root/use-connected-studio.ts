import { StudioScreen } from '@blacksmith/apps-sdk/screen'
import { useEffect, useState } from 'react'
import { StudioHooksOf } from '../hooks/studio-hooks'
import type { StudioValue } from './studio-value-context'

export interface ConnectedStudio {
  /** Null until Studio answers. */
  value: StudioValue | null
  /** Studio refused or never answered the connection. */
  failed: boolean
}

/** Connects the screen to Studio once, gives it its hooks, and follows where it is open. A connection that comes
 *  after the screen is gone is closed at once. */
export function useConnectedStudio(): ConnectedStudio {
  const [state, setState] = useState<ConnectedStudio>({ value: null, failed: false })

  useEffect(() => {
    let gone = false
    let screen: StudioScreen | null = null
    let stop: (() => unknown) | undefined
    StudioScreen.connect().then(
      (connected) => {
        if (gone) return connected.close()
        screen = connected
        const studio = Object.assign(connected, StudioHooksOf.of(connected))
        setState({ value: { studio, context: connected.context }, failed: false })
        stop = connected.onContextChange((context) =>
          setState((current) => (current.value ? { ...current, value: { ...current.value, context } } : current)),
        )
      },
      (error: unknown) => {
        console.error('Studio refused the connection', error)
        if (!gone) setState({ value: null, failed: true })
      },
    )
    return () => {
      gone = true
      stop?.()
      screen?.close()
    }
  }, [])

  return state
}

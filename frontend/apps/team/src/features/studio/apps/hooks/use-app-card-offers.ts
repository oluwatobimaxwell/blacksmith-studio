import { useMemo } from 'react'
import type { StudioKind } from '../types'
import { composerAppCardsOf } from '../utils/app-card'
import { useShownApps } from './use-shown-apps'

/** The cards the apps that show in this kind of chat add to its composer, each with its app. */
export function useAppCardOffers(kind: StudioKind) {
  const { apps } = useShownApps(kind)
  return useMemo(() => composerAppCardsOf(apps), [apps])
}

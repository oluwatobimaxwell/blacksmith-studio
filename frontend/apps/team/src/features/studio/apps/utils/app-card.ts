import type { AppCard, ProjectApp } from '@blacksmith/api'
import type { AppApiTarget } from './app-api-request'
import { rpcFailure, rpcResult } from './app-bridge'
import type { BridgeAnswer } from './bridge-answer'

/** The bridge method a card's picker hands back what was picked with. */
export const APP_CARD_METHOD = 'studio/card'

const LONGEST_TITLE = 120
const LONGEST_TEXT = 8000

/** One of an app's composer cards, as the `+` menu offers it. */
export interface ComposerAppCard {
  card: AppCard
  api: AppApiTarget
  /** The app's name, which the card is marked with. */
  appName: string
}

/** What a card's picker handed back: a title for its chip, and the text the agent reads. */
export interface PickedCard {
  title: string
  text: string
}

/** A card waiting above the box for the next message. */
export interface AppCardRef extends PickedCard {
  key: string
  appName: string
  label: string
  icon: string
}

/** What a picker handed back, or null where it gave no title or text, or too much. */
export function pickedCardOf(params: unknown): PickedCard | null {
  const { title, text } = (params ?? {}) as { title?: unknown; text?: unknown }
  if (typeof title !== 'string' || typeof text !== 'string') return null
  const named = title.trim()
  const said = text.trim()
  return named && said && named.length <= LONGEST_TITLE && said.length <= LONGEST_TEXT
    ? { title: named, text: said }
    : null
}

/** A card to wait above the box, from its app's card and what its picker gave. */
export const appCardRefOf = (offered: ComposerAppCard, picked: PickedCard): AppCardRef => ({
  key: `${offered.api.installationId}:${offered.card.kind}:${picked.title}`,
  appName: offered.appName,
  label: offered.card.label,
  icon: offered.card.icon,
  ...picked,
})

/** A message with the cards picked for it: what the person wrote, then each card, named by its app and kind, with
 *  the text its app gave. */
export function appCardsMessage(cards: readonly AppCardRef[], text: string): string {
  const blocks = cards.map((card) => `From ${card.appName}, ${card.label} "${card.title}":\n${card.text}`)
  return [text.trim(), ...blocks].filter(Boolean).join('\n\n')
}

/** Each of these apps' composer cards. */
export const composerAppCardsOf = (apps: readonly ProjectApp[]): ComposerAppCard[] =>
  apps.flatMap((app) =>
    app.outside.composer_cards.map((card) => ({
      card,
      api: { installationId: app.id, studioApi: app.outside.studio_api },
      appName: app.outside.name,
    })),
  )

/** What a card is called where it is offered or waits: "Milestone from Roadmap". */
export const cardFromApp = (label: string, appName: string) => `${label} from ${appName}`

const BAD_CARD = 'A card is a "title" and the "text" the agent reads.'

/** Takes the card a picker hands back, for `onCard`. */
export const appCardAnswer =
  (onCard: (picked: PickedCard) => void): BridgeAnswer =>
  (id, params) => {
    const picked = pickedCardOf(params)
    if (!picked) return rpcFailure(id, -32602, BAD_CARD)
    onCard(picked)
    return rpcResult(id, {})
  }

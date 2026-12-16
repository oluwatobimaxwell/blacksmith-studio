import { createContext, useContext, type ReactNode } from 'react'
import type { QuotaAction } from '@blacksmith/api'

/** Where a learning topic a message names can be opened. */
export type TopicHref = (specialization: string, topicId: string) => string

/**
 * The links a conversation offers that lead into the app: a topic a message
 * names, and where to go about a limit that refused a send. Given as the
 * app's own hooks, called where the conversation is, so they read the route
 * that is open there. An app without such pages leaves them out.
 */
export interface ConversationLinks {
  useTopicHref?: () => TopicHref | undefined
  useQuotaFailureHrefs?: () => Partial<Record<QuotaAction, string>>
}

const ConversationLinksContext = createContext<ConversationLinks>({})

/** `links` must not change between renders: its hooks are called as hooks. */
export function ConversationLinksProvider({ links, children }: { links: ConversationLinks; children: ReactNode }) {
  return <ConversationLinksContext.Provider value={links}>{children}</ConversationLinksContext.Provider>
}

const none = () => undefined
const noHrefs = () => ({})

export function useTopicHref(): TopicHref | undefined {
  return (useContext(ConversationLinksContext).useTopicHref ?? none)()
}

export function useQuotaFailureHrefs(): Partial<Record<QuotaAction, string>> {
  return (useContext(ConversationLinksContext).useQuotaFailureHrefs ?? noHrefs)()
}

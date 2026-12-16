import type { Agent } from '@blacksmith/api'
import { AgentIntro } from '@blacksmith/common'
import { useConversationScreenContext } from '../conversation-screen'

interface TeammateThreadEmptyStateProps {
  agent: Agent
  /** The teammate's opening line, in their own voice and about this
   *  piece of work. Replaces the intro on the agent record, which is a
   *  first-meeting line — "Welcome in, I'm the one who keeps us
   *  aligned" — written for the DM where you meet them. Read in a
   *  thread opened off a sprint board it answers a question nobody
   *  asked, and says nothing about the sprint. */
  intro: string
  /** Openers, in the words of the work this thread is about. Supplied
   *  by the page: what is worth asking about a sprint is not what is
   *  worth asking about a ticket, and a shared default would put one
   *  page's questions on the other. */
  starters: readonly string[]
  /** Introduced by their face and name alone, with no team, role or pronouns. */
  isNameOnly?: boolean
}

/**
 * What the panel shows before anything has been said in it.
 *
 * The same `AgentIntro` the teammate DM opens with, so a conversation
 * started from a sprint does not look like a different product from
 * the one started from the team page — and so the teammate arrives as
 * a person with a face and a role rather than as an empty box with a
 * cursor in it.
 *
 * `sm` density because this one lives in a panel rather than a page.
 * The portrait and spacing that read as generous in a full column read
 * as an intro that has to be scrolled past in a 460px one.
 *
 * The introduction is the work's, not the teammate's. Their own is a
 * first-meeting line and this is not a first meeting — the reader has
 * a board or a ticket open behind this panel, and what they need is
 * for the person to say what they can be asked about *here*.
 *
 * The starters are the point. An apprentice who has just found a way
 * to ask a senior engineer a question still has to think of the
 * question, and "what do I even ask" is where most of them stop. Three
 * openers about the work in front of them is the difference between a
 * feature that exists and one that gets used.
 */
export function TeammateThreadEmptyState({
  agent,
  intro,
  starters,
  isNameOnly = false,
}: TeammateThreadEmptyStateProps) {
  const { send, isSending, conversationId } = useConversationScreenContext()

  return (
    <AgentIntro
      name={agent.name}
      role={isNameOnly ? '' : agent.role}
      avatarUrl={agent.avatar_url}
      teamLabel={isNameOnly ? null : agent.team?.label}
      pronouns={isNameOnly ? null : agent.pronouns}
      intro={intro}
      starters={starters}
      size="sm"
      onStart={(starter) => void send(starter)}
      // Nothing can be sent until the thread resolves — and the thread
      // here is scoped, so it is a round trip rather than a lookup.
      isDisabled={isSending || !conversationId}
    />
  )
}

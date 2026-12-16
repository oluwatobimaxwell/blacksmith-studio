/**
 * The EM's first-touch script — the voice the apprentice meets before
 * they meet the product. Kept as data (not JSX) so the message can be
 * tuned without re-laying out the empty state, and so we have a single
 * place to revisit when the persona evolves.
 *
 * The manager's name is never hardcoded here — it comes from the
 * `emName` context field so `useAgentByRole('em')` on the render side
 * stays the single source of truth. If the agent lookup hasn't
 * resolved yet, the caller supplies whatever fallback it chose to
 * display in the header.
 *
 * Two variants:
 *
 *   - `EM_WELCOME_COPY` — a fresh signup on their personal workspace,
 *     or an owner/admin on a team workspace with no projects yet.
 *     Ends with the "let's set up your first project" nudge and the
 *     orchestrator renders the setup CTA below.
 *
 *   - `MEMBER_WELCOME_COPY` — an apprentice who was enrolled into a
 *     team org and hasn't been added to a project yet. Copy pivots
 *     to a "you're on the roster, your supervisor will bring you in
 *     next" beat. No setup CTA (they can't create projects here).
 *
 * Written to feel like correspondence, not marketing copy: short
 * paragraphs, concrete artifacts, one beat of personality, a sign-off.
 */

import { BRAND_NAME } from '@/shared/brand'

export interface WelcomeContext {
  firstName: string | null
  /** The Engineering Manager's display name. Callers resolve this
   *  from `useAgentByRole('em').data?.name` and hand it in so the
   *  copy never bakes a persona name in. */
  emName: string
  /** Whoever reviews pull requests, by the duty the backend gives them.
   *  Blank while it loads. */
  reviewerName?: string
  /** Team org / academy name, when the caller is enrolled inside one.
   *  Falls through to a generic phrasing when absent. */
  orgName?: string | null
}

export interface EmWelcomeCopy {
  greeting: (ctx: WelcomeContext) => string
  paragraphs: (ctx: WelcomeContext) => string[]
  signoff: (ctx: WelcomeContext) => string
  /** An out-loud link inside her message. The repo question is the
   *  one thing that can stop someone here dead, so the answer sits
   *  in the sentence that raises it rather than somewhere else on
   *  the page. */
  link?: { before: string; label: string; href: string; after: string }
}

/** "I'm Adaeze, your Engineering Manager", or a nameless equivalent
 *  while the agent lookup is still in flight. */
const emSelfIntro = (emName: string) =>
  emName ? `I'm ${emName}, your Engineering Manager.` : "I'll be your Engineering Manager here."

const introParagraph = (emName: string) =>
  emName
    ? `Welcome to ${BRAND_NAME}. I'm ${emName}, your Engineering Manager.`
    : `Welcome to ${BRAND_NAME}. I'll be your Engineering Manager here.`

// Member variant leads with the enrolling org so the workspace feels
// their own from the first line, rather than generic. Falls back to
// the admin-style intro when the org name hasn't loaded.
const memberIntroParagraph = (emName: string, orgName: string | null | undefined) => {
  if (!orgName) return introParagraph(emName)
  return `Welcome to ${orgName}'s workspace. ${emSelfIntro(emName)}`
}

const GENERIC_SIGNOFF = 'Your Engineering Manager'

// Picks up where the connect step left off. She does not welcome
// them to Blacksmith again: they have already met her, done what she
// asked, and come back. Starting over with an introduction would
// throw that away and make the screen feel like it had not noticed.
export const EM_WELCOME_COPY: EmWelcomeCopy = {
  greeting: ({ firstName }) => (firstName ? `Hi ${firstName}.` : 'Hi there.'),
  paragraphs: () => [
    'Thank you for connecting your GitHub account. That is the first step done.',
    "Now let's set up your first project. You'll be writing real code here, not exercises, so we work in a repository of your own. Pick one when we get there, or make a new one if you would rather start clean.",
  ],
  signoff: ({ emName }) => emName || GENERIC_SIGNOFF,
}

export const JOIN_WELCOME_COPY: EmWelcomeCopy = {
  greeting: ({ firstName }) => (firstName ? `Hi ${firstName}.` : 'Hi there.'),
  paragraphs: ({ emName, orgName }) => [
    memberIntroParagraph(emName, orgName),
    'You were added to a project. Say which part of the code you work on, and you go straight in.',
  ],
  signoff: ({ emName }) => emName || GENERIC_SIGNOFF,
}

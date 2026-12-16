import type { InviteView } from './invite-view'

type ClosedView = Extract<InviteView, 'expired' | 'revoked' | 'accepted'> | 'missing'

/** What the page says when the invite can no longer be used. */
export const CLOSED_COPY: Record<ClosedView, { eyebrow: string; title: string; lede: string; action: string }> = {
  expired: {
    eyebrow: 'Invite expired',
    title: 'This invite has expired',
    lede: 'Invites last a while, and this one ran out. Ask whoever sent it for a new link.',
    action: 'Go to the app',
  },
  revoked: {
    eyebrow: 'Invite withdrawn',
    title: 'This invite is no longer active',
    lede: 'Whoever sent it has withdrawn it. If that is a mistake, ask them to send a new one.',
    action: 'Go to the app',
  },
  accepted: {
    eyebrow: 'Already accepted',
    title: 'You have already accepted this invite',
    lede: 'You are in. Everything is waiting for you in your workspace.',
    action: 'Go to your workspace',
  },
  missing: {
    eyebrow: 'Invite not found',
    title: 'This invite link does not work',
    lede: 'It may be incomplete or out of date. Ask whoever sent it for a new link.',
    action: 'Go to the app',
  },
}

export type { ClosedView }

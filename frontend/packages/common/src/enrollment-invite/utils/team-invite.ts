import type { InviteVersion } from '../types'
import { orgName } from './org-name'

export const TEAM_INVITE: InviteVersion = {
  workspaceLabel: 'Team',
  eyebrow: () => 'Team invite',
  title: (invite) =>
    invite.invited_to_project_name
      ? `You’re invited to work on ${invite.invited_to_project_name}`
      : `You’re invited to join ${orgName(invite)}`,
  lede: (invite) =>
    `${orgName(invite)} builds with AI on Blacksmith Studio. Accept and you start on ${invite.invited_to_project_name || 'their projects'} straight away.`,
  steps: () => [
    ['Say where you work', 'Choose the part of the code you work on.'],
    ['Pick up a ticket', 'Your first task is waiting on the board.'],
    ['Ship with reviews', 'Every pull request gets a careful review before it merges.'],
  ],
  privacy: (invite) =>
    `${orgName(invite)} sees your work on its projects. Your conversations with the agent stay private.`,
  acceptLabel: 'Accept and join the team',
}

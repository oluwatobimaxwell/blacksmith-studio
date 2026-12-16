import type { EnrollmentInvitePreview } from '@blacksmith/api'

/** What the invite page says for one kind of workspace. Each part reads
 *  the invite, so it can name the workspace and the project. */
export interface InviteVersion {
  /** What the workspace is, under its name: "Team". */
  workspaceLabel: string
  eyebrow: (invite: EnrollmentInvitePreview) => string
  title: (invite: EnrollmentInvitePreview) => string
  lede: (invite: EnrollmentInvitePreview) => string
  /** What happens after they accept, in order. */
  steps: (invite: EnrollmentInvitePreview) => [string, string][]
  /** What the workspace will see, in one sentence. */
  privacy: (invite: EnrollmentInvitePreview) => string
  /** Anything particular to this kind worth checking before accepting, as label and value. */
  facts?: (invite: EnrollmentInvitePreview) => [string, string][]
  acceptLabel: string
}

/** Where the invite stands, before who is looking at it. */
export type InviteState = 'open' | 'expired' | 'revoked' | 'accepted'

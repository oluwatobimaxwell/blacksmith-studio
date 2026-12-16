import type { DocsView } from '@/features/docs/utils'

/** What the Artifacts tab lists: every artifact, the unread ones, or the ones handed to this chat. */
export type ArtifactsTab = DocsView | 'chat'

export const asArtifactsTab = (value: string): ArtifactsTab => (value === 'unread' || value === 'chat' ? value : 'all')

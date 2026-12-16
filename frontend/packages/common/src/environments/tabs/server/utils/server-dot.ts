import type { LiveDotIntent } from '@blacksmith/ui-kit'

/** A server's state as a dot: online, offline, or still waiting to connect. */
export const SERVER_DOT: Record<string, LiveDotIntent> = { online: 'success', offline: 'danger', waiting: 'pending' }

import type { StudioStatus } from '@/features/studio/screen/utils/studio-status'

/** The word at a sidebar chat's end while its session is under way, in its colour; none otherwise. */
export const CHAT_TONE_WORD: Record<StudioStatus['tone'], { label: string; color: string } | null> = {
  working: { label: 'Working', color: 'success' },
  waiting: { label: 'Waiting', color: 'warning' },
  ready: null,
  idle: null,
}

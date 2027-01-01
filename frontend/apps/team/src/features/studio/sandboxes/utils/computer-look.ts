import type { DeskState } from './desk-computers'

/** How a computer on the desk is drawn by how it stands: its screen, its frame, the lines on its screen and whether
 *  they move. Green only while an agent works, amber while one starts; a free one is dark, a held one dashed. */
export const COMPUTER_LOOK: Record<
  DeskState,
  { screen: string; frame: string; lines: string | null; glow: string; isLive: boolean; isDashed: boolean }
> = {
  working: {
    screen: 'linear-gradient(180deg, rgba(34,197,94,0.22), rgba(34,197,94,0.06))',
    frame: 'success',
    lines: 'success',
    glow: '0 0 18px rgba(34,197,94,0.28)',
    isLive: true,
    isDashed: false,
  },
  starting: {
    screen: 'linear-gradient(180deg, rgba(245,158,11,0.2), rgba(245,158,11,0.05))',
    frame: 'warning',
    lines: 'warning',
    glow: '0 0 14px rgba(245,158,11,0.22)',
    isLive: true,
    isDashed: false,
  },
  idle: {
    screen: 'surface.raised',
    frame: 'border.strong',
    lines: 'ink.faint',
    glow: 'none',
    isLive: false,
    isDashed: false,
  },
  unseen: {
    screen: 'surface.raised',
    frame: 'border.strong',
    lines: 'ink.faint',
    glow: 'none',
    isLive: false,
    isDashed: false,
  },
  free: { screen: 'surface.canvas', frame: 'border', lines: null, glow: 'none', isLive: false, isDashed: false },
  held: { screen: 'transparent', frame: 'border', lines: null, glow: 'none', isLive: false, isDashed: true },
}

/** The lines of code on a lit screen, as widths of it, one after another: a screen's worth, drawn twice to scroll. */
export const SCREEN_LINES = ['62%', '40%', '74%', '28%', '55%', '46%'] as const

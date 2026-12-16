import { keyframes } from '@emotion/react'
import { statusIntents, statusPill } from '../components/status-pill'

const ringPulse = keyframes`
  0% { transform: scale(1); opacity: 0.8; }
  100% { transform: scale(1.35); opacity: 0; }
`

const blink = keyframes`
  50% { opacity: 0.25; }
`

const caretBlink = keyframes`
  0%, 49% { opacity: 1; }
  50%, 100% { opacity: 0; }
`

const still = { '@media (prefers-reduced-motion: reduce)': { animation: 'none' } }

const ring = {
  content: '""',
  position: 'absolute',
  inset: 0,
  borderRadius: 'full',
  border: '1.5px solid',
  borderColor: 'rgba(0, 0, 0, 0.3)',
  animation: `${ringPulse} 2.2s ease-out infinite`,
  _dark: { borderColor: 'rgba(255, 255, 255, 0.35)' },
  ...still,
}

/** A meetings-list status as the site's status pill. */
function pill(intent: keyof typeof statusIntents) {
  return {
    ...statusPill,
    ...statusIntents[intent],
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    '& .chakra-text': { fontSize: 'inherit', fontWeight: 'inherit', color: 'inherit' },
  }
}

/**
 * The site's call stage: `.tilev`, `.speak`, `.ring`, `.tag`, `.bars`,
 * `.cc` and `.live .rec`. Read with `useLayerStyle`, because the tile
 * and its children set the same keys inline.
 */
export const meetingLayerStyles = {
  callTile: {
    borderRadius: 'xl',
    border: '1px solid',
    borderColor: 'border.subtle',
    boxShadow: 'none',
    background:
      'radial-gradient(120% 90% at 50% 0%, var(--chakra-colors-surface-paper), var(--chakra-colors-surface-raised) 70%)',
    _dark: { background: 'radial-gradient(120% 90% at 50% 0%, #1d1d1d, #131313 70%)' },
  },
  callTileSpeaking: {
    borderRadius: 'xl',
    border: '1px solid',
    borderColor: 'rgba(0, 0, 0, 0.28)',
    boxShadow: 'none',
    background: 'surface.raised',
    _dark: { borderColor: 'rgba(255, 255, 255, 0.28)', background: '#141414' },
  },
  callTileGlow: {
    background:
      'radial-gradient(90% 70% at 50% 35%, color-mix(in srgb, var(--chakra-colors-brand) 11%, transparent), transparent 70%)',
  },
  callRing: {
    inset: '-6px',
    border: 'none',
    opacity: 1,
    '&::before': ring,
    '&::after': { ...ring, animationDelay: '1.1s' },
  },
  callTag: {
    position: 'absolute',
    left: '12px',
    bottom: '12px',
    maxW: 'calc(100% - 24px)',
    gap: '6px',
    px: '9px',
    py: '4px',
    borderRadius: 'pill',
    color: 'ink.muted',
    bg: 'rgba(255, 255, 255, 0.7)',
    boxShadow: 'hairline',
    backdropFilter: 'blur(6px)',
    _dark: { bg: 'rgba(0, 0, 0, 0.45)', boxShadow: 'none' },
    '& > .chakra-text:first-of-type': {
      fontSize: '11.5px',
      fontWeight: 500,
      color: 'inherit',
      letterSpacing: 'normal',
    },
  },
  talkBar: { bg: 'ink', borderRadius: '2px', ...still },
  liveDot: {
    w: '7px',
    h: '7px',
    bg: 'danger',
    animation: `${blink} 1.6s infinite`,
    ...still,
  },
  liveCaption: {
    '&:last-of-type': {
      px: '16px',
      py: '12px',
      borderRadius: '12px',
      border: '1px solid',
      borderColor: 'border.subtle',
      bg: 'blackAlpha.50',
      _dark: { bg: 'whiteAlpha.50' },
    },
    '&:last-of-type p::after': {
      content: '""',
      display: 'inline-block',
      w: '6px',
      h: '13px',
      ml: '3px',
      verticalAlign: '-2px',
      bg: 'ink.muted',
      animation: `${caretBlink} 1s step-end infinite`,
      ...still,
    },
  },
  meetingLive: { ...pill('success'), '& > :first-child': { bg: 'currentColor' } },
  meetingMissed: pill('warning'),
  meetingCancelled: pill('neutral'),
}

export const meetingTextStyles = {
  liveClock: {
    fontFamily: 'mono',
    fontSize: '11.5px',
    fontWeight: 400,
    color: 'ink.muted',
    letterSpacing: 'normal',
  },
  captionSpeaker: { fontSize: '12px', fontWeight: 500, color: 'ink.faint' },
}

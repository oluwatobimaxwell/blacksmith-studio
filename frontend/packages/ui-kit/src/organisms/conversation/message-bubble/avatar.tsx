import { Box } from '@chakra-ui/react'
import type { Participant } from '../types'

const TONE_STYLES = {
  agent: {
    bg: 'linear-gradient(135deg, var(--chakra-colors-slate-700), var(--chakra-colors-slate-900))',
    color: 'white',
  },
  user: {
    bg: 'linear-gradient(135deg, var(--chakra-colors-slate-500), var(--chakra-colors-slate-700))',
    color: 'surface.paper',
  },
  system: {
    bg: 'surface.subtle',
    color: 'ink.muted',
  },
} as const

export function Avatar({ participant, hidden }: { participant: Participant; hidden: boolean }) {
  const tone = TONE_STYLES[participant.tone ?? 'user']

  return (
    <Box
      w="36px"
      h="36px"
      borderRadius="full"
      display="grid"
      placeItems="center"
      fontSize="13px"
      fontWeight={600}
      letterSpacing="-0.01em"
      flexShrink={0}
      mt="2px"
      visibility={hidden ? 'hidden' : 'visible'}
      bg={tone.bg}
      color={tone.color}
      boxShadow="inset 0 1px 0 rgba(255,255,255,0.12)"
      overflow="hidden"
      aria-hidden
    >
      {participant.avatarSrc ? (
        <Box as="img" src={participant.avatarSrc} alt={participant.avatarLabel} w="full" h="full" objectFit="cover" />
      ) : (
        participant.avatarLabel
      )}
    </Box>
  )
}

import { Box } from '@chakra-ui/react'
import { keyframes } from '@emotion/react'
import { Avatar } from '../../atoms/avatar'

/** The ring leaving the face. Scale and fade rather than a `box-shadow`
 *  spread: the shadow helpers in the theme are ink-alpha, which is
 *  invisible on a dark strip, while a bordered ring takes a semantic
 *  colour that resolves in both modes. */
const ripple = keyframes`
  0%   { transform: scale(1);    opacity: 0.5; }
  70%  { transform: scale(1.55); opacity: 0; }
  100% { transform: scale(1.55); opacity: 0; }
`

const SIDE = { '2xs': '16px', xs: '24px', sm: '28px', md: '32px' } as const

export interface WorkingAvatarProps {
  /** Whose face it is, and the initials fallback when `src` is
   *  missing. Never pass a placeholder like "Your EM" — a surface with
   *  no agent loaded should render something else entirely rather than
   *  a stranger's initials. */
  name: string
  src?: string
  size?: keyof typeof SIDE
  /** False keeps the face and drops the motion, for the same component
   *  once the work has landed. */
  isWorking?: boolean
  /** What the ring is saying, for a reader who cannot see it. */
  label?: string
}

/**
 * A teammate's face, ringed while they are mid-task.
 *
 * The banners that announce work in flight used to lead with a pulsing
 * dot. The dot said *something* was happening; the sentence beside it
 * said *who* was doing it, and the two never met. Putting the face
 * there closes that — the banner is a person telling you they are on
 * something, and it should look like one — while the ring keeps the
 * in-flight claim the dot was making.
 *
 * The ring is the only thing here. A typing badge pinned to the face
 * was tried and cut: at strip scale it lands as a coloured blob over
 * someone's chin, and the dots read far better trailing the sentence
 * itself, where `TypingIndicator size="sm"` puts them.
 *
 * Motion is off under `prefers-reduced-motion`, where the ring settles
 * into a static halo — nothing here is load-bearing on movement.
 */
export function WorkingAvatar({ name, src, size = 'sm', isWorking = true, label }: WorkingAvatarProps) {
  const side = SIDE[size]

  return (
    <Box
      position="relative"
      w={side}
      h={side}
      flexShrink={0}
      role="img"
      aria-label={label ?? (isWorking ? `${name}, working` : name)}
    >
      {isWorking && (
        <Box
          position="absolute"
          inset={0}
          borderRadius="full"
          border="1px solid"
          borderColor="brand"
          animation={`${ripple} 2s ease-out infinite`}
          pointerEvents="none"
          sx={{
            '@media (prefers-reduced-motion: reduce)': {
              animation: 'none',
              opacity: 0.35,
            },
          }}
        />
      )}

      {/* The initials read their size off Chakra's variable, which only
          its named sizes set; a box size alone leaves them at `md`'s. */}
      <Avatar src={src} name={name} boxSize={side} size="xs" aria-hidden />
    </Box>
  )
}

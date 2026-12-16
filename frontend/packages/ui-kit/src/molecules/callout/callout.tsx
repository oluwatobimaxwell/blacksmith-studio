import { Box, HStack, type BoxProps } from '@chakra-ui/react'
import { type ReactNode } from 'react'
import { LiveDot } from '../../atoms/live-dot'
import { Text } from '../../atoms/text'
import { gradients } from '../../theme/gradients'
import { isForgeBased } from '../../theme/theme-name'

export interface CalloutProps extends Omit<BoxProps, 'children'> {
  eyebrow?: ReactNode
  attribution?: ReactNode
  children: ReactNode
}

// Classic: a drop shadow and, in dark mode, a faint border. Forge: the
// 16px card corner and a hairline, no drop shadow.
const FRAME: BoxProps = isForgeBased
  ? { borderRadius: 'xl', boxShadow: 'hairline', border: '1px solid', borderColor: 'transparent' }
  : {
      borderRadius: 'lg',
      boxShadow: 'lg',
      border: '1px solid',
      borderColor: 'transparent',
      _dark: { borderColor: 'whiteAlpha.100', boxShadow: 'md' },
    }

export function Callout({ eyebrow, attribution, children, ...rest }: CalloutProps) {
  return (
    <Box
      position="relative"
      overflow="hidden"
      // `surface.spotlight` reads as a deep anchor against a light
      // canvas and lifts slightly above the dark canvas — same
      // editorial role, mode-aware shade.
      bg="surface.spotlight"
      color="slate.100"
      px="32px"
      py="28px"
      {...FRAME}
      _before={{
        content: '""',
        position: 'absolute',
        top: '-120px',
        right: '-100px',
        width: '380px',
        height: '380px',
        background: gradients.cardGlowDarkStrong,
        pointerEvents: 'none',
      }}
      _after={{
        content: '""',
        position: 'absolute',
        bottom: '-100px',
        left: '-80px',
        width: '280px',
        height: '280px',
        background: gradients.cardGlowDarkSubtle,
        pointerEvents: 'none',
      }}
      {...rest}
    >
      {eyebrow && (
        <HStack gap="sm" mb="sm" position="relative">
          <LiveDot size="sm" />
          <Text as="span" variant="eyebrow" color="artemis.300" fontWeight={700} letterSpacing="widest">
            {eyebrow}
          </Text>
        </HStack>
      )}
      <Box
        position="relative"
        fontFamily="heading"
        fontSize="28px"
        fontWeight={500}
        color="white"
        lineHeight="snug"
        letterSpacing="tight"
        maxW="720px"
      >
        {children}
      </Box>
      {attribution && (
        <Box
          mt="md"
          position="relative"
          fontFamily="mono"
          fontSize="10.5px"
          color="slate.400"
          fontWeight={600}
          letterSpacing="wider"
          textTransform="uppercase"
        >
          {attribution}
        </Box>
      )}
    </Box>
  )
}

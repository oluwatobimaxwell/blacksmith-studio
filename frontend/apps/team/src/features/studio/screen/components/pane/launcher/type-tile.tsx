import type { ReactNode } from 'react'
import { Center } from '@chakra-ui/react'

/** A mark on a small rounded tile tinted with `color`, as types and pages are shown in the launcher. */
export function TypeTile({ color, size = 32, children }: { color: string; size?: number; children: ReactNode }) {
  return (
    <Center
      as="span"
      boxSize={`${size}px`}
      flexShrink={0}
      borderRadius="md"
      position="relative"
      color={color}
      _before={{ content: '""', position: 'absolute', inset: 0, borderRadius: 'inherit', bg: color, opacity: 0.14 }}
    >
      {children}
    </Center>
  )
}

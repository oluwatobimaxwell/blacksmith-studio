import { createElement } from 'react'
import { Center } from '@chakra-ui/react'
import type { EnvironmentKindEnum } from '@blacksmith/api'
import { KIND_ICONS, KIND_TINTS } from '../utils/environment-kinds'

/** An environment's mark: its type's icon on a small tile. */
export function EnvironmentMark({ kind, size = 28 }: { kind: EnvironmentKindEnum; size?: number }) {
  const tint = KIND_TINTS[kind]
  return (
    <Center w={`${size}px`} h={`${size}px`} borderRadius="md" bg={tint.bg} color={tint.color} flexShrink={0}>
      {createElement(KIND_ICONS[kind], { size: Math.round(size * 0.5), 'aria-hidden': true })}
    </Center>
  )
}

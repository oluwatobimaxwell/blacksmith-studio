import { Avatar, Flex } from '@blacksmith/ui-kit'
import { KIND_FAMILY, type SearchKind } from '../../queries/search'
import { KIND_ICON } from '../utils'

interface ResultMarkProps {
  kind: SearchKind
  /** People get a face; a generic person glyph where a real avatar
   *  could go reads as a missing image, not as a type marker. */
  name?: string
  avatarUrl?: string
  isActive?: boolean
  size?: 'sm' | 'md'
}

const BOX = { sm: '28px', md: '34px' }
const GLYPH = { sm: 14, md: 16 }

export function ResultMark({ kind, name, avatarUrl, isActive = false, size = 'sm' }: ResultMarkProps) {
  if (KIND_FAMILY[kind] === 'people' && name) {
    return (
      <Avatar
        name={name}
        src={avatarUrl || undefined}
        boxSize={BOX[size]}
        borderWidth="1px"
        borderColor={isActive ? 'accent.line' : 'border.subtle'}
      />
    )
  }

  const Glyph = KIND_ICON[kind]
  return (
    <Flex
      align="center"
      justify="center"
      flexShrink={0}
      boxSize={BOX[size]}
      borderRadius="md"
      border="1px solid"
      bg={isActive ? 'accent.soft' : 'surface.subtle'}
      borderColor={isActive ? 'accent.line' : 'border.subtle'}
      color={isActive ? 'accent.text' : 'ink.muted'}
      transition="background 0.12s ease, color 0.12s ease, border-color 0.12s ease"
    >
      <Glyph size={GLYPH[size]} strokeWidth={1.9} aria-hidden />
    </Flex>
  )
}

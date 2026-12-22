import { Avatar } from '@blacksmith/ui-kit'
import { KIND_FAMILY, type SearchKind } from '../../queries/search'
import { KIND_ICON } from '../utils'

interface ResultMarkProps {
  kind: SearchKind
  /** A person gets their face. */
  name?: string
  avatarUrl?: string
}

export function ResultMark({ kind, name, avatarUrl }: ResultMarkProps) {
  if (KIND_FAMILY[kind] === 'people' && name) {
    return <Avatar name={name} src={avatarUrl || undefined} boxSize="20px" />
  }
  const Glyph = KIND_ICON[kind]
  return <Glyph size={16} strokeWidth={1.9} aria-hidden />
}

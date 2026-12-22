import {
  BookOpen,
  Boxes,
  CircleDot,
  FileText,
  GraduationCap,
  Hash,
  Layers,
  LayoutGrid,
  MessageCircle,
  MessageSquare,
  MessagesSquare,
  SquareTerminal,
  PenLine,
  User,
  UserRound,
  Video,
} from 'lucide-react'
import type { ComponentType } from 'react'
import type { SearchKind } from '../../queries/search'

interface IconProps {
  size?: number
  strokeWidth?: number
  'aria-hidden'?: boolean
}

/** One glyph per kind, and no colour: the glyph and the group heading say what a row is. */
export const KIND_ICON: Record<SearchKind, ComponentType<IconProps>> = {
  session: SquareTerminal,
  chat: MessageCircle,
  task: CircleDot,
  sprint: LayoutGrid,
  feature: Layers,
  doc: FileText,
  note: PenLine,
  channel: Hash,
  message: MessageSquare,
  walkthrough: MessagesSquare,
  meeting: Video,
  teammate: UserRound,
  member: User,
  topic: GraduationCap,
  tech: BookOpen,
  project: Boxes,
}

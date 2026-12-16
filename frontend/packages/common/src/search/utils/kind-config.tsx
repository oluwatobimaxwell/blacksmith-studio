import {
  BookOpen,
  Boxes,
  CircleDot,
  FileText,
  GraduationCap,
  Hash,
  Layers,
  LayoutGrid,
  MessageSquare,
  MessagesSquare,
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

/**
 * One glyph per kind — and no colour.
 *
 * Fourteen tinted marks would turn every result list into a paint
 * chart, and the kit's palette is one accent and a slate ramp on
 * purpose. Differentiation comes from the glyph and the label; the
 * only thing that ever takes accent is the row under the cursor, so
 * "where am I" stays the loudest signal on screen.
 */
export const KIND_ICON: Record<SearchKind, ComponentType<IconProps>> = {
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

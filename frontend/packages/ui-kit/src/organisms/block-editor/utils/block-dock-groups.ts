import {
  CodeXml,
  File,
  Film,
  Heading1,
  Heading2,
  Heading3,
  Image,
  List,
  ListChecks,
  ListCollapse,
  ListOrdered,
  Minus,
  Music,
  Quote,
  Table,
  type LucideIcon,
} from 'lucide-react'

/** A block the doc's floating bar can put in, by the key BlockNote's slash menu gives it, with the kit's icon. */
export interface BlockDockInsert {
  key: string
  icon: LucideIcon
}

/** What the floating bar puts in: a table on its own, then media, lists, and every other kind of block. The slash
 *  menu's item of the same key does the inserting, so the bar and '/' always agree. */
export const BLOCK_DOCK_GROUPS = {
  table: { key: 'table', icon: Table },
  media: [
    { key: 'image', icon: Image },
    { key: 'video', icon: Film },
    { key: 'audio', icon: Music },
    { key: 'file', icon: File },
  ],
  lists: [
    { key: 'bullet_list', icon: List },
    { key: 'numbered_list', icon: ListOrdered },
    { key: 'check_list', icon: ListChecks },
    { key: 'toggle_list', icon: ListCollapse },
  ],
  blocks: [
    { key: 'heading', icon: Heading1 },
    { key: 'heading_2', icon: Heading2 },
    { key: 'heading_3', icon: Heading3 },
    { key: 'quote', icon: Quote },
    { key: 'code_block', icon: CodeXml },
    { key: 'divider', icon: Minus },
  ],
} satisfies Record<string, BlockDockInsert | BlockDockInsert[]>

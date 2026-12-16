import { Code2, MessageSquare } from 'lucide-react'
import type { UnderlineTab } from '@blacksmith/ui-kit'
import type { ChatsArea } from './chats-area'

/** The sidebar's two lists, as its tabs offer them. */
export const CHATS_AREA_TABS: UnderlineTab<ChatsArea>[] = [
  { value: 'code', label: 'Code', icon: <Code2 size={14} /> },
  { value: 'chat', label: 'Chat', icon: <MessageSquare size={14} /> },
]

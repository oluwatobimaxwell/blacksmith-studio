import { Code2, MessageSquare } from 'lucide-react'
import type { SegmentedControlOption } from '@blacksmith/ui-kit'
import type { ChatsArea } from './chats-area'

/** The sidebar's two lists, as its switch offers them: an icon each, named in its tooltip. */
export const CHATS_AREA_TABS: SegmentedControlOption<ChatsArea>[] = [
  { value: 'chat', label: '', icon: <MessageSquare size={14} />, ariaLabel: 'Chat', tooltip: 'Chat' },
  { value: 'code', label: '', icon: <Code2 size={14} />, ariaLabel: 'Code', tooltip: 'Code' },
]

import { CircleCheck, CircleDot } from 'lucide-react'
import { UnderlineTabs, type UnderlineTab } from '@blacksmith/ui-kit'
import type { MyTasksState } from '../../../queries/tasks'

const TABS: UnderlineTab<MyTasksState>[] = [
  { value: 'open', label: 'Open', icon: <CircleDot size={14} aria-hidden />, ariaLabel: 'Open' },
  { value: 'done', label: 'Done', icon: <CircleCheck size={14} aria-hidden />, ariaLabel: 'Done' },
]

interface Props {
  value: MyTasksState
  onChange: (next: MyTasksState) => void
}

/** Open work, or work that is finished, as the underlined tabs the rest of the app uses. */
export function MyTasksStateTabs({ value, onChange }: Props) {
  return <UnderlineTabs tabs={TABS} value={value} onChange={onChange} ariaLabel="Which tasks" />
}

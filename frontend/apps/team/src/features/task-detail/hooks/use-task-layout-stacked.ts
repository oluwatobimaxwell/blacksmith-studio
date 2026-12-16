import { useElementWidth } from '@blacksmith/common/hooks'
import { TASK_LAYOUT_STACKED_BELOW } from '../utils/task-layout-stacked-below'

/** Whether the ticket's layout is too narrow for its details beside its work, measured on the element `ref` is set on. */
export function useTaskLayoutStacked() {
  const { ref, width } = useElementWidth()
  return { ref, isStacked: width > 0 && width < TASK_LAYOUT_STACKED_BELOW }
}

import { ShellPageHead } from '@blacksmith/common/shell-page'
import type { WorkHome } from '../hooks/use-work-home'

/** The workspace home's head: the greeting, alone. */
export function WorkHead({ home }: { home: WorkHome }) {
  return <ShellPageHead title={home.greeting} />
}

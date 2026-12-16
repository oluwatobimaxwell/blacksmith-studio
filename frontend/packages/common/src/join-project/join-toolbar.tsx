import { Breadcrumb, Toolbar } from '@blacksmith/ui-kit'

interface JoinToolbarProps {
  projectName?: string
  /** Unknown until the entrance's version is; the bar keeps its place. */
  title?: string
  onClose: () => void
}

/** The entrance's header: where they are, as the other entrances say
 *  it, and the way out. */
export function JoinToolbar({ projectName, title, onClose }: JoinToolbarProps) {
  const items = [projectName, title].filter(Boolean).map((label) => ({ label }))
  return <Toolbar start={<Breadcrumb items={items} />} onClose={onClose} closeLabel="Close" />
}

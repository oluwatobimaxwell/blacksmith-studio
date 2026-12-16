import { Code2, FileCode2 } from 'lucide-react'
import { Button, EmptyState } from '@blacksmith/ui-kit'

interface Props {
  teammateName: string
  /** Opens the chat beside the page, its quick actions narrowed to building. */
  onBuild: () => void
}

/** Nothing on the branch yet: who writes the change, and asking them to build it, in the chat beside the page. */
export function ChangesEmpty({ teammateName, onBuild }: Props) {
  return (
    <EmptyState
      flex={1}
      justify="center"
      icon={<FileCode2 size={22} aria-hidden />}
      title="No changes yet"
      description={`${teammateName} writes the change on this branch. Ask them to build it, and it shows here file by file, to read and comment on.`}
      action={
        <Button variant="primary" leftIcon={<Code2 size={14} aria-hidden />} onClick={onBuild}>
          Build it
        </Button>
      }
    />
  )
}

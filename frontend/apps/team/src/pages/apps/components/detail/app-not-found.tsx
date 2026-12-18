import { Puzzle } from 'lucide-react'
import { EmptyState } from '@blacksmith/ui-kit'

/** An app's page for one the workspace does not have, such as one just removed. */
export function AppNotFound() {
  return (
    <EmptyState
      icon={<Puzzle />}
      title="This app isn't in the workspace"
      description="It may have been removed. The apps the workspace has are on the Apps page."
    />
  )
}

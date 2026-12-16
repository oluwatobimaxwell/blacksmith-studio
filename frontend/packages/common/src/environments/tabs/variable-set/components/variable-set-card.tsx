import type { ReactNode } from 'react'
import { KeyRound } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { EmptyState, SearchInput, SettingsCard, Skeleton } from '@blacksmith/ui-kit'
import type { VariableSetEditorModel } from '../hooks/use-variable-set-editor'
import { QuickAddRow } from './quick-add-row'
import { VariableList } from './variable-list'

interface Props {
  set: VariableSetEditorModel
  /** Right of the shared ones' heading, such as a link to where they are changed. */
  sharedAction?: ReactNode
  /** The shared ones changed here too, rather than shown only. */
  editsShared?: boolean
}

/** A set's variables: one added in a line, found by name, its own to change, and for an environment the shared ones
 *  it reads. Adding by dialog and importing are the page's actions. */
export function VariableSetCard({ set, sharedAction, editsShared = false }: Props) {
  const isEmpty = !set.isLoading && set.total === 0 && set.inheritedTotal === 0

  return (
    <SettingsCard flush>
      <QuickAddRow form={set.quickForm} onKeyPaste={set.pasteIntoKey} />
      {set.isLoading ? (
        <Skeleton h="120px" m="lg" />
      ) : isEmpty ? (
        <EmptyState
          icon={<KeyRound />}
          title="No variables yet"
          description="Add the first one above, or import a .env file."
          py="xl"
        />
      ) : (
        <>
          <Box px="lg" py="sm" borderBottom="1px solid" borderColor="border.subtle">
            <SearchInput
              size="sm"
              maxW="280px"
              placeholder="Search by name"
              value={set.search}
              onChange={(event) => set.setSearch(event.target.value)}
              onClear={() => set.setSearch('')}
            />
          </Box>
          <VariableList
            title={set.ownTitle}
            rows={set.rows.own}
            emptyLabel={set.search ? 'No variable matches.' : 'None of its own yet. Add one above.'}
            onNoteClick={set.showBothOf}
            onEdit={set.edit}
            onRemove={set.askRemove}
          />
          {!set.isShared && (
            <VariableList
              title="From shared"
              rows={set.rows.inherited}
              emptyLabel={set.search ? 'No variable matches.' : 'No shared variables.'}
              onNoteClick={set.showBothOf}
              action={sharedAction}
              onEdit={editsShared ? set.edit : undefined}
              onRemove={editsShared ? set.askRemove : undefined}
            />
          )}
        </>
      )}
    </SettingsCard>
  )
}

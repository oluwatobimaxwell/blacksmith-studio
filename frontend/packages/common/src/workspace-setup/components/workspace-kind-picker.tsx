import { Fragment, type KeyboardEvent, type ReactNode } from 'react'
import { Box, VStack } from '@chakra-ui/react'
import { OrDivider, RecordFrame, radioStep } from '@blacksmith/ui-kit'
import type { WorkspaceKind, WorkspaceKindOption } from '../../workspace-app/types'
import { WorkspaceKindRow } from './workspace-kind-row'

interface Props {
  /** The kinds, in groups set apart by an "or" line. */
  groups: WorkspaceKindOption[][]
  value: WorkspaceKind
  onChange: (kind: WorkspaceKind) => void
  /** "Free for 7 days" or "Free plan" beside each kind, or nothing. */
  startLabelFor: (kind: WorkspaceKind) => string | null
  /** What the picked kind needs, opened under its row. */
  children?: ReactNode
}

/** What the workspace is for: one row each, the picked one marked, and
 *  how each starts free, when it does, with what the picked one needs opened under it.
 *  Arrow keys move the pick across every group. */
export function WorkspaceKindPicker({ groups, value, onChange, startLabelFor, children }: Props) {
  const kinds = groups.flat()
  const kindValues = kinds.map((option) => option.kind)
  const move = (event: KeyboardEvent, kind: WorkspaceKind) => {
    const next = radioStep(event, kindValues, kind)
    if (next) onChange(next)
  }

  return (
    <VStack role="radiogroup" aria-label="What the workspace is for" align="stretch" spacing="md">
      {groups.map((group, index) => (
        <Fragment key={group[0]!.kind}>
          {index > 0 && <OrDivider />}
          <RecordFrame>
            {group.map((option) => (
              <Box key={option.kind}>
                <WorkspaceKindRow
                  option={option}
                  isPicked={value === option.kind}
                  startLabel={startLabelFor(option.kind)}
                  onPick={() => onChange(option.kind)}
                  onKeyDown={(event) => move(event, option.kind)}
                />
                {value === option.kind && children}
              </Box>
            ))}
          </RecordFrame>
        </Fragment>
      ))}
    </VStack>
  )
}

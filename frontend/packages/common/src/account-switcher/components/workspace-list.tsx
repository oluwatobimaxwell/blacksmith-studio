import type { ReactNode } from 'react'
import { Check, Plus } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Divider, Flex, Text } from '@blacksmith/ui-kit'
import type { AccountWorkspace } from '../types'
import { AccountRow } from './account-row'
import { WorkspaceMark } from './workspace-mark'

interface WorkspaceListProps {
  workspaces: AccountWorkspace[]
  currentId: string | undefined
  onSelect: (id: string) => void
  onCreate?: () => void
  renderBadge?: (workspaceId: string) => ReactNode
}

/** Every workspace the caller can reach, the one they are in ticked,
 *  and a way to make another. */
export function WorkspaceList({ workspaces, currentId, onSelect, onCreate, renderBadge }: WorkspaceListProps) {
  return (
    <Flex direction="column" py="6px" role="group" aria-label="Workspaces">
      <Text px="md" pt="xs" pb="6px" fontSize="11.5px" fontWeight={500} color="ink.faint">
        Workspaces
      </Text>
      <Box maxH="320px" overflowY="auto">
        {workspaces.map((w) => (
          <AccountRow
            key={w.id}
            icon={<WorkspaceMark name={w.name} size="sm" />}
            label={w.name}
            isCurrent={w.id === currentId}
            onClick={() => onSelect(w.id)}
            trailing={
              <Flex align="center" gap="6px" flexShrink={0}>
                {renderBadge?.(w.id)}
                {w.id === currentId && (
                  <Box color="ink.muted" display="flex">
                    <Check size={14} aria-label="Current workspace" />
                  </Box>
                )}
              </Flex>
            }
          />
        ))}
      </Box>
      {onCreate && (
        <>
          <Divider my="6px" />
          <AccountRow icon={<Plus size={15} />} label="Create workspace" onClick={onCreate} />
        </>
      )}
    </Flex>
  )
}

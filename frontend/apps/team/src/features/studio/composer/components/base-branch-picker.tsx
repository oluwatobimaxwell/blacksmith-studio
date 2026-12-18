import { GitBranch } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Flex, Popover, PopoverContent, PopoverTrigger, SearchInput, Text, Tooltip } from '@blacksmith/ui-kit'
import { PickerSkeleton } from '@/shared/components/picker-skeleton'
import type { StudioBranch } from '../../utils/studio-branch'
import { useBaseBranchPicker } from '../hooks/use-base-branch-picker'
import { BaseBranchRow } from './base-branch-row'
import { TrayButton } from './tray-button'

interface Props {
  projectId: string
  work: StudioBranch
}

/** A tool in a codebase chat's composer, until the chat first pushes: the branch its work starts from and its pull
 *  request goes into, by name, the repository's default until another is chosen. */
export function BaseBranchPicker({ projectId, work }: Props) {
  const picker = useBaseBranchPicker(projectId, work)
  if (!picker.canPick) return null
  return (
    <Popover isOpen={picker.isOpen} onOpen={picker.onOpen} onClose={picker.onClose} placement="top-start" isLazy>
      <Tooltip label="The branch the work starts from" placement="top" openDelay={300}>
        <Box display="inline-flex">
          <PopoverTrigger>
            <TrayButton
              aria-label={picker.current ? `Base branch: ${picker.current}` : 'Base branch'}
              icon={<GitBranch size={14} aria-hidden />}
              label={
                picker.current ? (
                  <Text as="span" fontFamily="mono" fontSize="11.5px" color="inherit" noOfLines={1} maxW="140px">
                    {picker.current}
                  </Text>
                ) : undefined
              }
              isLoading={picker.isChoosing}
            />
          </PopoverTrigger>
        </Box>
      </Tooltip>
      <PopoverContent inPortal w="320px" p={0} overflow="hidden" borderRadius="xl" boxShadow="lg">
        <Box p="sm" borderBottom="1px solid" borderColor="border.subtle">
          <SearchInput
            autoFocus
            value={picker.query}
            onChange={(event) => picker.setQuery(event.target.value)}
            onClear={() => picker.setQuery('')}
            placeholder="Search branches"
            aria-label="Search branches"
            variant="filled"
          />
        </Box>
        <Flex direction="column" maxH="280px" overflowY="auto" p="xs" role="menu" aria-label="Base branch">
          {picker.isLoading && <PickerSkeleton rows={3} />}
          {!picker.isLoading && picker.branches.length === 0 && (
            <Text fontSize="12.5px" color="ink.muted" textAlign="center" py="md">
              No branch matches “{picker.query}”.
            </Text>
          )}
          {picker.branches.map((branch) => (
            <BaseBranchRow
              key={branch.name}
              branch={branch}
              isCurrent={branch.name === picker.current}
              onPick={() => picker.choose(branch.name)}
            />
          ))}
        </Flex>
        <Text fontSize="11.5px" color="ink.faint" px="md" py="xs" borderTop="1px solid" borderColor="border.subtle">
          Set before the agent first pushes; its pull request goes into this branch.
        </Text>
      </PopoverContent>
    </Popover>
  )
}

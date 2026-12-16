import { ArrowRight, Briefcase } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { WorkspaceOption } from '../use-move-project'

interface MoveSummaryProps {
  source: WorkspaceOption | null
  target: WorkspaceOption | null
}

/** Source ▸ target line-up. Muted when source and target match
 *  (nothing to move); lit up on the target once the user picks a
 *  different workspace. */
export function MoveSummary({ source, target }: MoveSummaryProps) {
  const isMoving = target !== null && source?.id !== target.id
  return (
    <Flex
      align="center"
      gap="md"
      p="md"
      borderWidth="1px"
      borderColor={isMoving ? 'accent.line' : 'border.subtle'}
      borderRadius="md"
      bg={isMoving ? 'accent.soft' : 'surface.subtle'}
      transition="all 150ms ease-out"
    >
      <OrgToken org={source} label="From" tone="ink" />
      <Box color={isMoving ? 'accent' : 'ink.muted'}>
        <ArrowRight size={16} />
      </Box>
      <OrgToken org={target} label="To" tone={isMoving ? 'accent' : 'ink.muted'} />
    </Flex>
  )
}

function OrgToken({ org, label, tone }: { org: WorkspaceOption | null; label: string; tone: string }) {
  return (
    <Flex direction="column" gap="xs" flex={1} minW={0}>
      <Text variant="eyebrow">{label}</Text>
      <Flex align="center" gap="sm">
        <Box color={tone}>
          <Briefcase size={14} />
        </Box>
        <Text fontSize="13px" color={tone} isTruncated>
          {org ? org.name : '—'}
        </Text>
      </Flex>
    </Flex>
  )
}

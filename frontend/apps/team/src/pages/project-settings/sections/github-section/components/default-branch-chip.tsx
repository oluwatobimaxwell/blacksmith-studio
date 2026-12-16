import { GitBranch, ShieldCheck } from 'lucide-react'
import { HStack } from '@chakra-ui/react'
import { Badge, Skeleton, Text } from '@blacksmith/ui-kit'
import type { ProjectBranch } from '@blacksmith/api'

interface Props {
  branch: ProjectBranch | undefined
  isLoading: boolean
  isError: boolean
}

/** The default branch's name, marked when GitHub protects it; or why there is none to show. */
export function DefaultBranchChip({ branch, isLoading, isError }: Props) {
  if (isLoading) return <Skeleton height="22px" width="120px" />
  if (!branch) {
    return (
      <Text fontSize="12.5px" color="ink.muted">
        {isError ? 'Unavailable' : 'No default set'}
      </Text>
    )
  }
  return (
    <HStack spacing="sm" align="center">
      <HStack
        spacing="sm"
        align="center"
        px="sm"
        py="xs"
        bg="surface.paper"
        border="1px solid"
        borderColor="border.subtle"
        borderRadius="sm"
      >
        <GitBranch size={12} aria-hidden />
        <Text fontFamily="mono" fontSize="12.5px" color="ink">
          {branch.name}
        </Text>
      </HStack>
      {branch.is_protected && (
        <Badge intent="neutral" size="sm">
          <HStack spacing="sm" align="center">
            <ShieldCheck size={10} aria-hidden />
            <Text fontSize="11px">Protected</Text>
          </HStack>
        </Badge>
      )}
    </HStack>
  )
}

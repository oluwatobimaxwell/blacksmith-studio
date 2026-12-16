import { GitBranch } from 'lucide-react'
import { HStack } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

/** A git branch, with its mark. */
export function BranchLabel({ branch }: { branch: string }) {
  return (
    <HStack as="span" spacing="3px" color="ink.muted">
      <GitBranch size={12} aria-hidden />
      <Text as="span" variant="mono" fontSize="12px" color="ink.muted">
        {branch}
      </Text>
    </HStack>
  )
}

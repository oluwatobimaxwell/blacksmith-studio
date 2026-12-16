import { GitPullRequest } from 'lucide-react'
import { Flex } from '@chakra-ui/react'
import { Button, Text } from '@blacksmith/ui-kit'
import { useQuickActionsRequestContext } from '../../composer/components/quick-actions-request-context'
import { CREATE_PR } from '../utils/create-pr'

/** The branch has changes and no pull request yet: opening one, by sending the teammate the skill for it, where there
 *  is a composer to send from. */
export function PrNotOpened() {
  const actions = useQuickActionsRequestContext()
  return (
    <Flex align="center" justify="space-between" gap="md" wrap="wrap" p="md" borderRadius="lg" bg="surface.paper">
      <Text fontSize="13px" fontWeight={600} color="ink">
        No pull request yet
      </Text>
      {actions && (
        <Button
          size="xs"
          variant="secondary"
          leftIcon={<GitPullRequest size={12} aria-hidden />}
          onClick={() => actions.run(CREATE_PR)}
        >
          Create pull request
        </Button>
      )}
    </Flex>
  )
}

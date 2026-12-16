import { Wrench } from 'lucide-react'
import { Flex } from '@chakra-ui/react'
import { Button, Text } from '@blacksmith/ui-kit'
import { useQuickActionsRequestContext } from '../../composer/components/quick-actions-request-context'
import { FIX_CHECKS_QUERY } from '../utils/fix-checks-query'

/** The pull request's foot when a check failed: merging waits, and the composer's quick actions narrowed to fixing the
 *  checks. Nothing where there is no composer to ask. */
export function PrFixChecks() {
  const actions = useQuickActionsRequestContext()
  if (!actions) return null
  return (
    <Flex
      align="center"
      justify="space-between"
      gap="md"
      wrap="wrap"
      pt="sm"
      borderTop="1px solid"
      borderColor="border.subtle"
    >
      <Text fontSize="12px" color="ink.muted">
        Merging waits on every check
      </Text>
      <Button
        size="xs"
        variant="secondary"
        leftIcon={<Wrench size={12} aria-hidden />}
        onClick={() => actions.open(FIX_CHECKS_QUERY)}
      >
        Fix issues
      </Button>
    </Flex>
  )
}

import { ExternalLink, GitMerge, Wrench } from 'lucide-react'
import { Flex } from '@chakra-ui/react'
import { Button, Link, Text } from '@blacksmith/ui-kit'
import type { PrStatus } from '@blacksmith/api'
import type { PrStatusState } from '../hooks/use-pr-status'
import { hasFailedCheck, mergeAction } from '../utils/pr-status-copy'
import { PrFixChecks } from './pr-fix-checks'

interface Props {
  status: PrStatus
  pr: PrStatusState
  /** The pull request on GitHub, where conflicts can also be resolved by hand. */
  prUrl: string | null
  /** Offer to send the failing checks to be fixed here, where nothing else does. */
  canFixChecks?: boolean
}

/**
 * The foot of the pull request's block: merging, once every check has passed and GitHub can (which closes the ticket),
 * with where it goes on the left and the button on the right. When a check failed, the composer's quick actions narrowed to
 * fixing them, where asked; while they only run, nothing: the checks above say so. When it conflicts with its base or has fallen behind it, the developer can be sent to bring it up to date in
 * the chat, or the owner can resolve it on GitHub.
 */
export function PrMergeActions({ status, pr, prUrl, canFixChecks = false }: Props) {
  const action = mergeAction(status)
  if (action === 'checks' && canFixChecks && hasFailedCheck(status)) return <PrFixChecks />
  if (!action || action === 'checks') return null
  const base = status.base_ref || 'the base branch'

  const isConflict = action === 'conflicts'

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
      {action === 'merge' ? (
        <>
          <Text fontSize="12px" color="ink.muted">
            Into{' '}
            <Text as="span" fontFamily="mono" color="ink">
              {base}
            </Text>{' '}
            · one squashed commit
          </Text>
          <Button
            size="xs"
            variant="primary"
            leftIcon={<GitMerge size={13} aria-hidden />}
            onClick={() => pr.merge.send()}
            isLoading={pr.merge.asking === ''}
          >
            Merge
          </Button>
        </>
      ) : (
        <>
          {isConflict && prUrl ? (
            <Link
              href={`${prUrl}/conflicts`}
              isExternal
              fontSize="12px"
              color="ink.muted"
              display="inline-flex"
              alignItems="center"
              gap="4px"
            >
              Resolve on GitHub <ExternalLink size={11} aria-hidden />
            </Link>
          ) : (
            <Text fontSize="12px" color="ink.muted">
              {isConflict ? 'Conflicts' : 'Behind'} with{' '}
              <Text as="span" fontFamily="mono" color="ink">
                {base}
              </Text>
            </Text>
          )}
          <Button
            size="xs"
            variant="secondary"
            leftIcon={<Wrench size={12} aria-hidden />}
            onClick={pr.conflicts.confirm.onOpen}
          >
            {isConflict ? 'Fix conflicts' : 'Bring up to date'}
          </Button>
        </>
      )}
    </Flex>
  )
}

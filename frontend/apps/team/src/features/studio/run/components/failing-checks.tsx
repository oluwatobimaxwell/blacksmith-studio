import { Button, Flex, useDisclosure } from '@blacksmith/ui-kit'
import type { PrCheck } from '@blacksmith/api'
import { PrCheckRow } from './pr-check-row'

/** How many failing checks are named before the rest wait behind a click. */
const NAMED = 3

/** The checks that did not pass, by name, each opening its log on GitHub; the first few, and the rest opened in place
 *  from how many more there are, and folded back again. */
export function FailingChecks({ checks }: { checks: readonly PrCheck[] }) {
  const all = useDisclosure()
  const failed = checks.filter((check) => check.result === 'failed')
  if (failed.length === 0) return null
  const more = failed.length - NAMED
  const shown = all.isOpen ? failed : failed.slice(0, NAMED)
  return (
    <Flex direction="column" mx="-sm">
      {shown.map((check) => (
        <PrCheckRow key={`${check.name}-${check.url}`} check={check} />
      ))}
      {more > 0 && (
        <Button
          variant="link"
          size="sm"
          fontSize="12px"
          color="ink.muted"
          alignSelf="flex-start"
          px="sm"
          pt="2px"
          aria-expanded={all.isOpen}
          onClick={all.onToggle}
        >
          {all.isOpen ? 'Show fewer' : `and ${more} more`}
        </Button>
      )}
    </Flex>
  )
}

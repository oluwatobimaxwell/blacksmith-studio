import { Box, Flex } from '@chakra-ui/react'
import { Heading, SegmentedControl, Text } from '@blacksmith/ui-kit'
import type { Audience } from '../../hooks/use-credit-actions'
import type { useTeamTopUp } from '../../hooks/use-team-top-up'
import type { useTopUp } from '../../hooks/use-top-up'
import { AUDIENCES } from '../../utils/audiences'
import { PersonalPanel } from './personal-panel'
import { TeamPanel } from './team-panel'

interface AmountChooserProps {
  audience: Audience
  personal: ReturnType<typeof useTopUp>
  team: ReturnType<typeof useTeamTopUp>
  formatPrice: (cents: number) => string
  isDisabled?: boolean
  onAudience: (next: Audience) => void
}

/** The one question on the page: how many credits, for whom. */
export function AmountChooser({ audience, personal, team, formatPrice, isDisabled, onAudience }: AmountChooserProps) {
  return (
    <Box as="section" aria-labelledby="amount-chooser-title">
      <Flex align="center" justify="space-between" gap="md" wrap="wrap" mb="lg">
        <Heading id="amount-chooser-title" as="h2" size="sm">
          How many credits do you need?
        </Heading>
        <SegmentedControl
          options={AUDIENCES}
          value={audience}
          onChange={onAudience}
          size="sm"
          isFullWidth={false}
          ariaLabel="Who are these credits for?"
        />
      </Flex>

      {audience === 'personal' ? (
        <PersonalPanel topUp={personal} formatPrice={formatPrice} isDisabled={isDisabled} />
      ) : (
        <>
          <Text fontSize="13.5px" color="ink.muted" mb="lg">
            Tell us the team size and how long it should last, and we work out the amount.
          </Text>
          <TeamPanel team={team} isDisabled={isDisabled} />
        </>
      )}
    </Box>
  )
}

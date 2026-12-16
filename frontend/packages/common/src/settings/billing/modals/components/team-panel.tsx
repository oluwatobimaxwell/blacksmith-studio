import pluralize from 'pluralize'
import { Box, Flex } from '@chakra-ui/react'
import { Button, NumberField, Surface, Text } from '@blacksmith/ui-kit'
import type { useTeamTopUp } from '../../hooks/use-team-top-up'
import { RUNWAY_OPTIONS, TEAM_SIZE_OPTIONS } from '../../utils/estimate'
import { CountRow } from './count-row'

interface TeamPanelProps {
  /** The hook itself, mirroring how `PersonalPanel` takes `useTopUp`.
   *  Nine flat props all came from here, so adding a term to the maths
   *  meant editing three files to thread it through. */
  team: ReturnType<typeof useTeamTopUp>
  isDisabled?: boolean
}

/**
 * Buying for a team: how many people, for how long.
 *
 * A different question from the personal tab, which is why it is a
 * different tab. Someone topping up their own wallet wants an amount;
 * someone covering a team is provisioning headcount, and the numbers
 * they can answer are the roster and the runway — not a credit total.
 *
 * Two questions, then. It asked three, all as fields, and the third
 * was the one nobody could answer: a per-person credit rate is a unit
 * the buyer has never spent in, so it sat there as homework between
 * them and a purchase they had already decided to make. It is still
 * every term of the sum — the estimate is named in the sentence, and
 * the field is one click away for anyone who knows better. Showing the
 * working is what keeps this a decision rather than a quote; making
 * all of it typeable is what made it a form.
 */
export function TeamPanel({ team, isDisabled }: TeamPanelProps) {
  const { people, months, rate, credits, minCredits, inRange } = team

  return (
    <Flex direction="column" gap="xl">
      <CountRow
        label="How many people?"
        options={TEAM_SIZE_OPTIONS}
        value={people}
        // Bare numbers: the question above already supplies the noun,
        // and a row reading "2 people 3 people 5 people" spends its
        // width repeating it.
        formatOption={(n) => n.toLocaleString()}
        fieldLabel="Number of people"
        isDisabled={isDisabled}
        onChange={team.setPeople}
      />

      <CountRow
        label="For how long?"
        options={RUNWAY_OPTIONS}
        value={months}
        // A duration keeps its unit — "3" alone could be weeks.
        formatOption={(n) => `${n} ${pluralize('month', n)}`}
        fieldLabel="Number of months"
        isDisabled={isDisabled}
        onChange={team.setMonths}
      />

      <Surface borderRadius="lg" p="lg">
        <Text variant="eyebrow" color="ink.muted">
          The estimate
        </Text>
        {/* The sum said the way you would say it out loud, rather than
            as `2 × 3,500 × 1 = 7,000`: the form a buyer checks against
            what they meant. */}
        <Text color="ink.subtle" mt="sm">
          <Text as="span" fontWeight={600} color="ink">
            {credits.toLocaleString()} credits
          </Text>
          : {people} {pluralize('person', people)} spending {rate.toLocaleString()} a month, for {months}{' '}
          {pluralize('month', months)}.
        </Text>

        <Text fontSize="12.5px" color="ink.muted" mt="xs">
          Assumes everyone spends their full allowance. Most teams do not, and anything unused stays in the balance.
        </Text>

        {/* The product used to be floored to the minimum silently, so
            a rate of 1 became a 1,000-credit purchase and this never
            needed saying. Refusing and explaining is the honest
            answer. */}
        {!inRange && (
          <Text variant="muted" color="ink.muted" mt="xs">
            The smallest purchase is {minCredits.toLocaleString()} credits: the payment provider will not take a charge
            under that.
          </Text>
        )}

        {team.isRateOpen ? (
          <Box maxW="240px" mt="lg">
            <NumberField
              label="Credits per person, per month"
              value={rate}
              onChange={(_, n) => team.setRate(Number.isFinite(n) ? n : 1)}
              min={1}
              step={500}
              isDisabled={isDisabled}
            />
          </Box>
        ) : (
          <Button variant="subtle" size="sm" mt="md" onClick={team.editRate} isDisabled={isDisabled}>
            A different per-person estimate
          </Button>
        )}
      </Surface>
    </Flex>
  )
}

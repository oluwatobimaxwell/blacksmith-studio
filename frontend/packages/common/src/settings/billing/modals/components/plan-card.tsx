import { Box, Flex } from '@chakra-ui/react'
import { Badge, Button, Surface, Text } from '@blacksmith/ui-kit'
import type { PlanAdvantage } from '../../utils/plan-advantage'
import { planPerks } from '../../utils/plan-perks'
import { AssuranceList } from './assurance-list'

interface PlanCardProps {
  advantage: PlanAdvantage
  /** The plan's monthly price, in the reader's currency. */
  planPrice: string
  onSeePlans: () => void
}

/**
 * The same credits, carried every month, right under the one-off
 * purchase. It names the one plan that covers what is being bought;
 * the full range is behind the button.
 */
export function PlanCard({ advantage, planPrice, onSeePlans }: PlanCardProps) {
  return (
    <Surface as="section" tone="subtle" borderRadius="xl" p="xl" aria-labelledby="plan-card-title">
      <Flex align="center" justify="space-between" gap="md">
        <Text id="plan-card-title" variant="eyebrow" color="ink.muted">
          Or subscribe
        </Text>
        <Badge intent="success">More for your money</Badge>
      </Flex>

      <Flex align="baseline" justify="space-between" gap="md" mt="md">
        <Text as="span" fontSize="15px" fontWeight={600} color="ink">
          {advantage.name} plan
        </Text>
        <Box>
          <Text as="span" fontFamily="mono" fontSize="22px" fontWeight={600} letterSpacing="-0.02em">
            {planPrice}
          </Text>
          <Text as="span" fontSize="13px" color="ink.muted">
            {' '}
            a month
          </Text>
        </Box>
      </Flex>

      <Text fontSize="13.5px" color="ink.subtle" mt="sm">
        <Text as="span" color="ink" fontWeight={600}>
          {advantage.monthlyCredits.toLocaleString()} credits
        </Text>{' '}
        every month, {advantage.extraCredits.toLocaleString()} more than this top-up buys once.
      </Text>

      <Box mt="md">
        <AssuranceList items={planPerks(advantage)} tone="success" />
      </Box>

      <Button variant="secondary" w="full" mt="lg" onClick={onSeePlans}>
        See plans
      </Button>
    </Surface>
  )
}

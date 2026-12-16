import { Link as RouterLink } from 'react-router-dom'
import { Box } from '@chakra-ui/react'
import { Button, EmptyStateIcon, Flex, Heading, Surface, Text } from '@blacksmith/ui-kit'
import { planNeededHref, type PlanNeededCopy } from './plan-needed-copy'
import { PlanNeededPoints } from './plan-needed-points'

/** The icon tile's size inside a page. */
const ICON = { w: '48px', h: '48px' }

export interface PlanNeededCardProps {
  copy: PlanNeededCopy
  /** Where to choose a plan, and where to fix a payment, in the host's routes. */
  plansHref: string
  paymentHref: string
  /** A small label over the title, naming what was being started: "Live preview". */
  eyebrow?: string
}

/** Why the plan stops this, that the work is safe, and the one thing
 *  to do about it, in place of a form inside a page. */
export function PlanNeededCard({ copy, plansHref, paymentHref, eyebrow }: PlanNeededCardProps) {
  const { icon: Icon } = copy
  // A link the host can't build yet would lead nowhere: leave it out.
  const href = planNeededHref(copy, { plansHref, paymentHref })
  return (
    <Surface tone="paper" size="md" position="relative" w="100%">
      <Flex direction="column" gap="md">
        <EmptyStateIcon color={copy.glow} {...ICON}>
          <Icon />
        </EmptyStateIcon>
        <Box>
          {eyebrow && <Text variant="eyebrow">{eyebrow}</Text>}
          <Heading as="h3" size="md" mt={eyebrow ? 'xs' : 0}>
            {copy.title}
          </Heading>
          <Text variant="body" mt="sm">
            {copy.body}
          </Text>
        </Box>
        <PlanNeededPoints points={copy.points} />
        {href && (
          <Flex gap="sm" wrap="wrap">
            <Button as={RouterLink} to={href} variant="primary">
              {copy.cta}
            </Button>
          </Flex>
        )}
      </Flex>
    </Surface>
  )
}

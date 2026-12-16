import { Box, Flex, Grid } from '@chakra-ui/react'
import { Alert, Button, ModalShell, PageHeader, Text } from '@blacksmith/ui-kit'
import type { CreditConfig } from '@blacksmith/api'
import type { Audience } from '../hooks/use-credit-actions'
import { useTopUpFlow } from '../hooks/use-top-up-flow'
import { AmountChooser } from './components/amount-chooser'
import { OrderSummary } from './components/order-summary'
import { PlanCard } from './components/plan-card'
import { ProviderChoiceModal } from './provider-choice-modal'

interface TopUpFlowProps {
  isOpen: boolean
  isCheckingOut: boolean
  config: CreditConfig | null
  /** A month's credit budget: sizes the amounts offered. */
  monthlyBudget: number
  /** Purchased credits already in the wallet. */
  currentBalance: number
  /** The org's own low-balance alert level. */
  lowBalanceThreshold: number
  /** Whose credits these are; reads the workspace's plan. */
  orgId?: string
  /** Where "See plans" goes. Without it no plan is offered. */
  plansPath?: string
  /** Which side is showing. Owned by `useCreditActions`. */
  audience: Audience
  onAudience: (next: Audience) => void
  onClose: () => void
  onConfirm: (credits: number, provider?: string) => void
}

/**
 * Buying credits, full screen. The amount is chosen on the left; the
 * order, its checkout button and the plan that would carry the same
 * credits every month stay pinned on the right.
 */
export function TopUpFlow({
  isOpen,
  isCheckingOut,
  config,
  monthlyBudget,
  currentBalance,
  lowBalanceThreshold,
  orgId,
  plansPath,
  audience,
  onAudience,
  onClose,
  onConfirm,
}: TopUpFlowProps) {
  const flow = useTopUpFlow({
    isOpen,
    config,
    monthlyBudget,
    currentBalance,
    lowBalanceThreshold,
    orgId,
    plansPath,
    audience,
    onConfirm,
  })
  const { active, provider, money } = flow

  return (
    <>
      <ModalShell isOpen={isOpen} onClose={onClose} isFullScreen>
        <Flex direction="column" h="full" bg="surface.canvas">
          <Box
            flexShrink={0}
            px={{ base: 'lg', md: 'xxl' }}
            py="lg"
            borderBottom="1px solid"
            borderColor="border.subtle"
            bg="surface.paper"
          >
            <Box maxW="1120px" mx="auto" w="full">
              <PageHeader eyebrow="Credits" title="Add credits" pb={0} />
            </Box>
          </Box>

          <Box flex="1" minH={0} overflowY="auto" px={{ base: 'lg', md: 'xxl' }} py="xxl">
            <Grid
              maxW="1120px"
              mx="auto"
              templateColumns={{ base: '1fr', lg: 'minmax(0, 1fr) 400px' }}
              gap={{ base: 'xl', lg: 'xxl' }}
              alignItems="start"
            >
              <Box>
                <Text variant="lede" color="ink.subtle" maxW="620px">
                  Credits cover the work your teammates do for you once the usage included in your plan is spent.
                </Text>
                {config && config.discount_percent > 0 && (
                  <Text fontSize="13.5px" color="ink" mt="sm">
                    Your {config.discount_plan_name} plan takes {config.discount_percent}% off every top-up.
                  </Text>
                )}
                {flow.isLowBalance && (
                  <Box mt="lg">
                    <Alert intent="warning">
                      Your balance is below the {lowBalanceThreshold.toLocaleString()}-credit alert you set.
                    </Alert>
                  </Box>
                )}

                <Box mt="xxl">
                  <AmountChooser
                    audience={audience}
                    personal={flow.personal}
                    team={flow.team}
                    formatPrice={money.format}
                    isDisabled={isCheckingOut}
                    onAudience={onAudience}
                  />
                </Box>
              </Box>

              {/* Pinned while the choices scroll, so the figure and the
                button that agrees to it are always in view. */}
              <Flex as="aside" direction="column" gap="lg" position={{ lg: 'sticky' }} top={0}>
                <OrderSummary
                  credits={active.credits}
                  price={flow.price}
                  chargeNote={flow.chargeNote}
                  saving={flow.saving}
                  horizon={active.horizon}
                  currentBalance={currentBalance}
                  action={
                    <Button
                      variant="primary"
                      size="lg"
                      w="full"
                      onClick={provider.start}
                      isLoading={isCheckingOut && !provider.isChoosing}
                      loadingText="Opening checkout…"
                      isDisabled={!active.inRange}
                    >
                      Continue to checkout · {flow.price}
                    </Button>
                  }
                />

                {flow.plan && (
                  <PlanCard
                    advantage={flow.plan.advantage}
                    planPrice={flow.plan.price}
                    onSeePlans={flow.plan.seePlans}
                  />
                )}
              </Flex>
            </Grid>
          </Box>
        </Flex>
      </ModalShell>

      {/* Outside the full-screen dialog: a nested modal's focus trap
        fights the outer one's. */}
      <ProviderChoiceModal
        isOpen={provider.isChoosing}
        isCheckingOut={isCheckingOut}
        options={provider.options}
        selected={provider.selected}
        purchase={`${active.credits.toLocaleString()} credits`}
        totalCents={active.totalCents}
        formatIn={money.formatIn}
        onSelect={provider.select}
        onClose={provider.close}
        onConfirm={provider.confirm}
      />
    </>
  )
}

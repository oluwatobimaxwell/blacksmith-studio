import type { ReactNode } from 'react'
import { Button, Flex, SettingsCard } from '@blacksmith/ui-kit'
import { BalanceFigure } from './balance-figure'

interface Props {
  title: string
  balance: number
  /** When the balance gets used, in a line. */
  note: string
  actionLabel: string
  onAction: () => void
  isActing?: boolean
  /** The wallet's tools, under the balance. */
  children?: ReactNode
}

/** Credits bought: how many are left, when they are used, and buying more. */
export function TopUpCard({ title, balance, note, actionLabel, onAction, isActing, children }: Props) {
  return (
    <SettingsCard
      title={title}
      description={note}
      action={
        <Button variant="primary" size="sm" onClick={onAction} isLoading={isActing}>
          {actionLabel}
        </Button>
      }
    >
      <Flex direction="column" gap="lg">
        <BalanceFigure value={balance.toLocaleString()} unit="credits" />
        {children}
      </Flex>
    </SettingsCard>
  )
}

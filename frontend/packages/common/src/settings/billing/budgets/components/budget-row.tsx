import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import {
  ActionMenu,
  Badge,
  ConfirmModal,
  Flex,
  IconButton,
  RecordRow,
  Text,
  type ActionMenuItem,
} from '@blacksmith/ui-kit'
import type { CreditBudget } from '@blacksmith/api'
import { useBudgetRow } from '../hooks/use-budget-row'
import { summariseBudget } from '../utils/summarise-budget'
import { BudgetMeter } from './budget-meter'

interface Props {
  budget: CreditBudget
  orgId: string | undefined
  onEdit: () => void
}

/** One cap: who it applies to, how much of it is gone, and the two
 *  things you can do to it. */
export function BudgetRow({ budget, orgId, onEdit }: Props) {
  const row = useBudgetRow(orgId, budget.id)
  const summary = summariseBudget(budget)

  const menuItems: ActionMenuItem[] = [
    { icon: <Pencil size={13} aria-hidden />, label: 'Edit', onClick: onEdit },
    { divider: true },
    {
      icon: <Trash2 size={13} aria-hidden />,
      label: 'Remove',
      onClick: row.confirm.onOpen,
      isDanger: true,
    },
  ]

  return (
    <>
      <RecordRow
        title={summary.scope}
        titleAfter={
          <>
            <Badge intent="neutral">{summary.period}</Badge>
            {!budget.is_active && <Badge intent="neutral">Paused</Badge>}
          </>
        }
        subtitle={
          <Flex direction="column" gap="sm">
            <Text
              fontSize="13px"
              color={summary.isOver ? 'danger' : 'ink.muted'}
              sx={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {summary.usage}
            </Text>
            <BudgetMeter ratio={summary.ratio} isOver={summary.isOver} />
            {summary.closest && (
              // Without this the meter looks like it is measuring the
              // total on the line above, which is the misreading the
              // whole split exists to avoid.
              <Text fontSize="13px" color="ink.muted">
                {summary.closest}
              </Text>
            )}
          </Flex>
        }
        end={
          <ActionMenu
            placement="bottom-end"
            trigger={
              <IconButton
                aria-label="Budget actions"
                size="xs"
                variant="ghost"
                icon={<MoreHorizontal size={16} aria-hidden />}
                color="ink.faint"
                _hover={{ color: 'ink.muted' }}
              />
            }
            items={menuItems}
            listProps={{ minW: '160px' }}
          />
        }
      />

      <ConfirmModal
        isOpen={row.confirm.isOpen}
        onClose={row.confirm.onClose}
        onConfirm={row.onDelete}
        title="Remove budget?"
        description="This budget will stop capping spend immediately. This can't be undone."
        confirmLabel="Remove"
        intent="danger"
        isLoading={row.isDeleting}
      />
    </>
  )
}

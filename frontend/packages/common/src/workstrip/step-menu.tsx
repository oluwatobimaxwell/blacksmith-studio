import { MoreHorizontal } from 'lucide-react'
import { ActionMenu, IconButton, type ActionMenuItem } from '@blacksmith/ui-kit'

interface StepMenuProps {
  /** The step's name, for the button's label. */
  label: string
  items: ActionMenuItem[]
}

/** The overflow menu beside a step's value, for the steps that own something editable. */
export function StepMenu({ label, items }: StepMenuProps) {
  return (
    <ActionMenu
      placement="bottom-start"
      trigger={
        <IconButton
          aria-label={`${label} actions`}
          icon={<MoreHorizontal size={13} aria-hidden />}
          size="xs"
          variant="ghost"
          color="ink.faint"
          flexShrink={0}
        />
      }
      items={items}
      listProps={{ minW: '210px' }}
    />
  )
}

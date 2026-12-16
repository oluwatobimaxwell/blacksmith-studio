import type { ElementType, ReactElement } from 'react'
import { Shapes } from 'lucide-react'
import type { DomainEnum } from '@blacksmith/api'
import { Button, Menu, MenuButton, MenuItemOption, MenuList, MenuOptionGroup } from '@blacksmith/ui-kit'
import { TASK_DOMAIN_LABEL, TASK_DOMAIN_ORDER } from '@/shared/utils'

interface TaskDomainMenuProps {
  value: DomainEnum
  onChange: (next: DomainEnum) => void
  isDisabled?: boolean
  /** What opens the menu, in place of the plain chip: a surface's own chip, styled to sit with its neighbours. */
  trigger?: ReactElement
}

/** The kind of work a task is, as a chip changed from a menu: frontend, backend and the like. */
export function TaskDomainMenu({ value, onChange, isDisabled, trigger }: TaskDomainMenuProps) {
  return (
    <Menu placement="bottom-start">
      {trigger ? (
        <MenuButton
          as={trigger.type as ElementType}
          {...(trigger.props as Record<string, unknown>)}
          isDisabled={isDisabled}
        />
      ) : (
        <MenuButton
          as={Button}
          variant="ghost"
          size="xs"
          isDisabled={isDisabled}
          leftIcon={<Shapes size={13} aria-hidden />}
          color="ink.muted"
        >
          {TASK_DOMAIN_LABEL[value]}
        </MenuButton>
      )}
      <MenuList minW="180px" maxH="320px" overflowY="auto">
        <MenuOptionGroup type="radio" value={value} onChange={(next) => onChange(next as DomainEnum)}>
          {TASK_DOMAIN_ORDER.map((domain) => (
            <MenuItemOption key={domain} value={domain} fontSize="13px">
              {TASK_DOMAIN_LABEL[domain]}
            </MenuItemOption>
          ))}
        </MenuOptionGroup>
      </MenuList>
    </Menu>
  )
}

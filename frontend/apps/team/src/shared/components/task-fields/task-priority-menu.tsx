import { Box } from '@chakra-ui/react'
import type { TaskPriorityEnum } from '@blacksmith/api'
import { Button, Menu, MenuButton, MenuItemOption, MenuList, MenuOptionGroup } from '@blacksmith/ui-kit'
import { TASK_PRIORITY_META, TASK_PRIORITY_ORDER } from '@/shared/utils'

interface TaskPriorityMenuProps {
  value: TaskPriorityEnum
  onChange: (next: TaskPriorityEnum) => void
  isDisabled?: boolean
}

/** A task's priority as a chip, a dot in its colour, changed from a menu, highest first. */
export function TaskPriorityMenu({ value, onChange, isDisabled }: TaskPriorityMenuProps) {
  const current = TASK_PRIORITY_META[value]
  return (
    <Menu placement="bottom-start">
      <MenuButton
        as={Button}
        variant="ghost"
        size="xs"
        isDisabled={isDisabled}
        leftIcon={<Box w="6px" h="6px" borderRadius="full" bg={current.color} />}
        color="ink.muted"
      >
        {current.label} priority
      </MenuButton>
      <MenuList minW="160px">
        <MenuOptionGroup type="radio" value={value} onChange={(next) => onChange(next as TaskPriorityEnum)}>
          {[...TASK_PRIORITY_ORDER].reverse().map((priority) => (
            <MenuItemOption key={priority} value={priority} fontSize="13px">
              {TASK_PRIORITY_META[priority].label}
            </MenuItemOption>
          ))}
        </MenuOptionGroup>
      </MenuList>
    </Menu>
  )
}

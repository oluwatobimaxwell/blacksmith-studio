import { Link2 } from 'lucide-react'
import { Button, Menu, MenuButton, MenuItemOption, MenuList, MenuOptionGroup, Text } from '@blacksmith/ui-kit'
import { chosenLabels, waitsOnLabel } from '@/shared/utils'

interface TaskDependsOnMenuProps {
  /** The keys of the tasks it waits on. */
  value: string[]
  onChange: (next: string[]) => void
  /** Every other task, numbered as the list shows it. */
  options: { value: string; number: number; label: string }[]
  isDisabled?: boolean
}

/** Which other tasks have to be done before this one can start. */
export function TaskDependsOnMenu({ value, onChange, options, isDisabled }: TaskDependsOnMenuProps) {
  return (
    <Menu closeOnSelect={false} placement="bottom-start">
      <MenuButton
        as={Button}
        variant="ghost"
        size="xs"
        color="ink.muted"
        maxW="280px"
        sx={{ '& > span': { overflow: 'hidden', textOverflow: 'ellipsis' } }}
        leftIcon={<Link2 size={13} aria-hidden />}
        isDisabled={isDisabled || options.length === 0}
      >
        {waitsOnLabel(chosenLabels(options, value))}
      </MenuButton>
      <MenuList maxH="320px" overflowY="auto">
        <MenuOptionGroup
          type="checkbox"
          value={value}
          onChange={(next) => onChange(Array.isArray(next) ? next : [next])}
        >
          {options.map((option) => (
            <MenuItemOption key={option.value} value={option.value}>
              <Text fontSize="13px" noOfLines={1}>
                {option.label}
              </Text>
            </MenuItemOption>
          ))}
        </MenuOptionGroup>
      </MenuList>
    </Menu>
  )
}

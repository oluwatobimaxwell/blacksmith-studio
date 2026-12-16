import type { ReactElement } from 'react'
import { HStack, SimpleGrid, useDisclosure } from '@chakra-ui/react'
import { IconButton } from '../../atoms/icon-button'
import { Popover, PopoverBody, PopoverContent, PopoverTrigger } from '../../atoms/popover'
import { Tooltip } from '../../atoms/tooltip'
import { ActionDockTrigger } from './action-dock-trigger'

export interface ActionDockChoiceOption<T extends string> {
  value: T
  label: string
  /** Its glyph at the bar's size (`dockIcon`). */
  icon: ReactElement
  /** What its tooltip says, when more than its label, such as its shortcut. */
  hint?: string
}

interface Props<T extends string> {
  options: readonly ActionDockChoiceOption<T>[]
  value: T
  onChange: (value: T) => void
  /** What is being chosen, such as "Screen", for screen readers. */
  ariaLabel: string
  /** Shown pressed, as a tool in hand is. */
  isActive?: boolean
  /** Laid out in a grid this many across; one row when left out. */
  columns?: number
}

/** A floating-bar choice: the current one's icon with a chevron, opening every choice as a row, or a grid, of icons. */
export function ActionDockChoice<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  isActive,
  columns,
}: Props<T>) {
  const menu = useDisclosure()
  const current = options.find((option) => option.value === value) ?? options[0]!
  const buttons = options.map((option) => (
    <Tooltip key={option.value} label={option.hint ?? option.label} openDelay={200}>
      <IconButton
        aria-label={option.label}
        aria-pressed={option.value === value}
        icon={option.icon}
        size="sm"
        borderRadius={columns ? 'md' : 'full'}
        variant={option.value === value ? 'soft' : 'ghost'}
        onClick={() => {
          onChange(option.value)
          menu.onClose()
        }}
      />
    </Tooltip>
  ))
  return (
    <Popover isLazy placement="top" isOpen={menu.isOpen} onOpen={menu.onOpen} onClose={menu.onClose}>
      <PopoverTrigger>
        <ActionDockTrigger aria-label={`${ariaLabel}: ${current.label}`} aria-pressed={isActive} icon={current.icon} />
      </PopoverTrigger>
      <PopoverContent w="auto" borderRadius={columns ? 'xl' : 'full'}>
        <PopoverBody p="xs">
          {columns ? (
            <SimpleGrid columns={columns} spacing="2px" role="group" aria-label={ariaLabel}>
              {buttons}
            </SimpleGrid>
          ) : (
            <HStack spacing="2px" role="group" aria-label={ariaLabel}>
              {buttons}
            </HStack>
          )}
        </PopoverBody>
      </PopoverContent>
    </Popover>
  )
}

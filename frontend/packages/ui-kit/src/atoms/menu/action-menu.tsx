import { Fragment, type ElementType, type ReactElement, type ReactNode } from 'react'
import { Text } from '../text'
import {
  Menu,
  MenuButton,
  MenuDivider,
  MenuGroup,
  MenuItem,
  MenuList,
  type MenuListProps,
  type MenuProps,
} from './menu'

export interface ActionMenuOption {
  label: ReactNode
  icon?: ReactElement
  command?: ReactNode
  onClick?: () => void
  isDisabled?: boolean
  isDanger?: boolean
  closeOnSelect?: boolean
  /** Mono one-line hint rendered below the item when `isDisabled` is
   *  true. Tells the user *why* the action isn't available — kinder
   *  than a silently dead row. */
  disabledHint?: ReactNode
}

export interface ActionMenuDivider {
  divider: true
}

export interface ActionMenuGroupItem {
  groupTitle: string
  items: ActionMenuOption[]
}

export type ActionMenuItem = ActionMenuOption | ActionMenuDivider | ActionMenuGroupItem

export interface ActionMenuProps extends Omit<MenuProps, 'children'> {
  trigger: ReactElement
  items: ActionMenuItem[]
  listProps?: MenuListProps
  listHeader?: ReactNode
  listFooter?: ReactNode
}

const isDivider = (item: ActionMenuItem): item is ActionMenuDivider => 'divider' in item && item.divider === true

const isGroup = (item: ActionMenuItem): item is ActionMenuGroupItem => 'groupTitle' in item

export function ActionMenu({ trigger, items, listProps, listHeader, listFooter, ...menuProps }: ActionMenuProps) {
  return (
    <Menu {...menuProps}>
      <MenuButton as={trigger.type as ElementType} {...(trigger.props as Record<string, unknown>)} />
      <MenuList {...listProps}>
        {listHeader}
        {items.map((item, i) => {
          if (isDivider(item)) return <MenuDivider key={`divider-${i}`} />
          if (isGroup(item)) {
            return (
              <MenuGroup key={`group-${i}`} title={item.groupTitle}>
                {item.items.map((sub, j) => renderOption(sub, `group-${i}-item-${j}`))}
              </MenuGroup>
            )
          }
          return renderOption(item, `item-${i}`)
        })}
        {listFooter}
      </MenuList>
    </Menu>
  )
}

function renderOption({ label, isDanger, command, disabledHint, isDisabled, ...rest }: ActionMenuOption, key: string) {
  return (
    <Fragment key={key}>
      <MenuItem
        color={isDanger ? 'danger' : undefined}
        command={command as string | undefined}
        isDisabled={isDisabled}
        {...rest}
      >
        {label}
      </MenuItem>
      {isDisabled && disabledHint && (
        <Text
          as="div"
          px="md"
          pt="xs"
          pb="xs"
          fontFamily="mono"
          fontSize="10.5px"
          color="ink.faint"
          letterSpacing="0.04em"
          maxW="300px"
          whiteSpace="normal"
          lineHeight="sm"
        >
          {disabledHint}
        </Text>
      )}
    </Fragment>
  )
}

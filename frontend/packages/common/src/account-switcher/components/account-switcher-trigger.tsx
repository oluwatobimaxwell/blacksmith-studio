import { forwardRef, type ReactNode } from 'react'
import { ChevronsUpDown } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { AccountWorkspace } from '../types'
import { WorkspaceMark } from './workspace-mark'

interface AccountSwitcherTriggerProps {
  workspace: AccountWorkspace | undefined
  isCollapsed: boolean
  /** A mark on the workspace, e.g. a dot when something needs a manager. */
  badge?: ReactNode
}

/** The foot of the sidebar: the workspace you are in, and what you are
 *  there. Opens the account popup. Collapsed, just the mark. */
export const AccountSwitcherTrigger = forwardRef<HTMLButtonElement, AccountSwitcherTriggerProps>(
  function AccountSwitcherTrigger({ workspace, isCollapsed, badge, ...rest }, ref) {
    const name = workspace?.name ?? 'Workspace'
    return (
      <Flex
        ref={ref}
        as="button"
        type="button"
        aria-label={`Account and workspace — ${name}`}
        align="center"
        gap="sm"
        w={isCollapsed ? '40px' : 'full'}
        h={isCollapsed ? '40px' : undefined}
        mx={isCollapsed ? 'auto' : undefined}
        justify={isCollapsed ? 'center' : 'flex-start'}
        px={isCollapsed ? 0 : 'sm'}
        py={isCollapsed ? 0 : '7px'}
        borderRadius="md"
        textAlign="left"
        _hover={{ bg: 'surface.subtle' }}
        _expanded={{ bg: 'surface.subtle' }}
        _focusVisible={{ outline: 'none', boxShadow: 'focus' }}
        transition="background 0.12s ease"
        {...rest}
      >
        <Box position="relative" flexShrink={0}>
          <WorkspaceMark name={name} />
          {badge && (
            <Box position="absolute" top="-3px" right="-3px">
              {badge}
            </Box>
          )}
        </Box>
        {!isCollapsed && (
          <>
            <Flex direction="column" flex={1} minW={0} gap="1px">
              <Text as="span" fontSize="13.5px" fontWeight={500} color="ink" noOfLines={1}>
                {name}
              </Text>
              <Text as="span" fontSize="11.5px" color="ink.muted" noOfLines={1}>
                {workspace?.subtitle ?? ''}
              </Text>
            </Flex>
            <Box color="ink.faint" flexShrink={0} display="flex">
              <ChevronsUpDown size={14} aria-hidden />
            </Box>
          </>
        )}
      </Flex>
    )
  },
)

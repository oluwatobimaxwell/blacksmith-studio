import { ChevronsUpDown, Plus } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Flex, LiveDot, Switcher, Text, type SwitcherItem } from '@blacksmith/ui-kit'
import type { EnvironmentFace } from '../utils'

interface Props {
  current: SwitcherItem
  /** How it stands, under its name. */
  face: EnvironmentFace
  items: SwitcherItem[]
  onSelect: (id: string) => void
  /** Adding one, for those who manage the project. */
  onAdd: (() => void) | null
}

/** The environment open, switched to another as the project switcher switches projects: its mark, its name, how it
 *  stands with the commit it serves, and adding a new one at the foot. */
export function EnvironmentSwitcher({ current, face, items, onSelect, onAdd }: Props) {
  const trigger = (
    <Flex
      as="button"
      type="button"
      title={current.label}
      align="center"
      gap="sm"
      w="full"
      px="sm"
      py="sm"
      borderRadius="md"
      borderWidth="1px"
      borderColor="border.subtle"
      bg="surface"
      textAlign="left"
      cursor="pointer"
      _hover={{ bg: 'surface.hover' }}
      transition="background 0.14s ease"
    >
      {current.avatar}
      <Flex direction="column" flex={1} minW={0}>
        <Text fontSize="13.5px" fontWeight={600} color="ink" noOfLines={1}>
          {current.label}
        </Text>
        <Flex align="center" gap="6px" minW={0}>
          {face.dot && <LiveDot intent={face.dot} size="sm" pulse={face.dot === 'working'} />}
          <Text as="span" fontSize="11.5px" color={face.dot === 'danger' ? 'danger' : 'ink.muted'} noOfLines={1}>
            {face.label}
          </Text>
          {face.sha && (
            <Text as="span" fontFamily="mono" fontSize="11px" color="ink.faint" flexShrink={0}>
              {face.sha}
            </Text>
          )}
        </Flex>
      </Flex>
      <Box color="ink.muted" flexShrink={0}>
        <ChevronsUpDown size={14} aria-hidden />
      </Box>
    </Flex>
  )

  return (
    <Switcher
      current={current}
      items={items}
      onSelect={(item) => onSelect(item.id)}
      isSearchable={items.length > 6}
      listLabel="Environments"
      emptyText="No other environments yet."
      placement="bottom-start"
      minWidth="260px"
      trigger={trigger}
      createAction={
        onAdd
          ? {
              icon: <Plus size={14} aria-hidden />,
              label: 'New environment',
              description: 'Production, staging, a branch, or your own.',
              onClick: onAdd,
            }
          : undefined
      }
    />
  )
}

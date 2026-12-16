import type { DragEvent, ReactNode } from 'react'
import { Flex, Text } from '@blacksmith/ui-kit'
import { startCodePathDrag, treeIndent, type DraggedCodePath } from '../utils'

interface TreeRowProps {
  depth: number
  onClick: () => void
  icon: ReactNode
  secondaryIcon: ReactNode
  label: string
  isActive?: boolean
  ariaExpanded?: boolean
  /** At the row's end: what changed in the file, or how many changed files the folder holds. */
  trailing?: ReactNode
  /** The path the row hands over when dragged out, to a composer, say. Not draggable without one. */
  dragged?: DraggedCodePath
}

/** One row of the tree: a folder or a file, indented to its depth. */
export function TreeRow({
  depth,
  onClick,
  icon,
  secondaryIcon,
  label,
  isActive = false,
  ariaExpanded,
  trailing,
  dragged,
}: TreeRowProps) {
  return (
    <Flex
      as="button"
      type="button"
      onClick={onClick}
      draggable={!!dragged || undefined}
      onDragStart={dragged ? (e: DragEvent) => startCodePathDrag(e.dataTransfer, dragged) : undefined}
      aria-expanded={ariaExpanded}
      align="center"
      gap="xs"
      w="full"
      textAlign="left"
      pl={treeIndent(depth)}
      pr="sm"
      py="7px"
      borderRadius="sm"
      color={isActive ? 'ink' : 'ink.muted'}
      bg={isActive ? 'surface.subtle' : 'transparent'}
      _hover={{ bg: 'surface.subtle', color: 'ink' }}
      _focusVisible={{ outline: 'none', boxShadow: 'ring' }}
    >
      <Flex as="span" color="ink.faint" flexShrink={0}>
        {icon}
      </Flex>
      <Flex as="span" color="ink.faint" flexShrink={0}>
        {secondaryIcon}
      </Flex>
      <Text as="span" fontSize="13.5px" fontFamily="mono" noOfLines={1} minW={0} flex={1}>
        {label}
      </Text>
      {trailing && (
        <Flex as="span" flexShrink={0}>
          {trailing}
        </Flex>
      )}
    </Flex>
  )
}

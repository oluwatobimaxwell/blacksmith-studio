import pluralize from 'pluralize'
import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { Box, HStack } from '@chakra-ui/react'
import { CornerDownLeft, Folder } from 'lucide-react'
import { Surface, Text } from '@blacksmith/ui-kit'
import { FileIcon } from '@blacksmith/common/codebase-explorer'
import type { TreeEntry } from '../../hooks/use-codebase-tree'

export interface EntryNodeData extends Record<string, unknown> {
  entry: TreeEntry
  isOpenInReader: boolean
}

export interface HubNodeData extends Record<string, unknown> {
  name: string
  fileCount: number
  incoming: number
  outgoing: number
  canGoUp: boolean
}

/** Handles exist so edges have somewhere to attach; nothing here is
 *  wired by hand. Pinned to the middle of the node rather than to an
 *  edge of it, which is what makes a line run straight from one card
 *  to another. Anchored top or bottom, every link in a ring leaves
 *  downwards and arrives upwards, and the result is a bowl of loops
 *  through the centre. */
const HIDDEN_HANDLE = {
  opacity: 0,
  width: 1,
  height: 1,
  minWidth: 1,
  minHeight: 1,
  border: 'none',
  background: 'transparent',
  pointerEvents: 'none' as const,
  left: '50%',
  top: '50%',
  transform: 'translate(-50%, -50%)',
}

/**
 * How a selected card paints itself.
 *
 * `accent` is near-black in light mode and **white** in dark, so text
 * on it cannot be white in both. The kit's own primary button says
 * white, then black under `_dark`, and this follows it — a selected
 * node that hardcoded white went white-on-white the moment anybody
 * used the product at night.
 */
const LIT = {
  bg: 'accent',
  borderColor: 'accent',
  color: 'white',
  _dark: { color: 'black' },
} as const

/** Secondary text on that same ground, which has the same problem. */
const LIT_SUBTLE = {
  color: 'whiteAlpha.800',
  _dark: { color: 'blackAlpha.700' },
} as const

const RESTING = {
  bg: 'surface.paper',
  borderColor: 'border',
  color: 'ink',
} as const

function Anchors() {
  return (
    <>
      <Handle type="target" position={Position.Top} style={HIDDEN_HANDLE} />
      <Handle type="source" position={Position.Bottom} style={HIDDEN_HANDLE} />
    </>
  )
}

/**
 * The folder you are standing in.
 *
 * Centre of the ring, and the way back out. It carries the two numbers
 * that describe a folder's relationship with the rest of the project —
 * what reaches in, what reaches out — because that is the question
 * "should I be worried about this folder" reduces to.
 */
export const HubNode = memo(function HubNode({ data }: NodeProps & { data: HubNodeData }) {
  return (
    <Box
      bg="surface.paper"
      borderWidth="1px"
      borderColor="border"
      borderRadius="full"
      w="150px"
      h="150px"
      display="flex"
      flexDirection="column"
      alignItems="center"
      justifyContent="center"
      textAlign="center"
      px="md"
      boxShadow="sm"
    >
      <Anchors />
      <Text fontSize="13.5px" fontWeight={600} color="ink" noOfLines={1} maxW="118px">
        {data.name}
      </Text>
      <Text fontSize="10.5px" color="ink.faint" mt="1px">
        {pluralize('file', data.fileCount, true)}
      </Text>
      {(data.incoming > 0 || data.outgoing > 0) && (
        <Text fontFamily="mono" fontSize="10px" color="ink.faint" mt="xs">
          {`${data.incoming} in · ${data.outgoing} out`}
        </Text>
      )}
      {data.canGoUp && (
        <HStack spacing="4px" color="ink.faint" mt="xs">
          <CornerDownLeft size={10} aria-hidden />
          <Text fontSize="9.5px">Click to go up</Text>
        </HStack>
      )}
    </Box>
  )
})

/**
 * A folder on the ring: a door.
 *
 * Squared off, where a file is round, so the two are told apart by
 * shape before anybody reads a word or notices an icon — which is the
 * only distinction that survives at a glance, at a distance, and in
 * greyscale.
 */
export const FolderNode = memo(function FolderNode({ data, selected }: NodeProps & { data: EntryNodeData }) {
  const { entry } = data
  return (
    <Surface
      {...(selected ? LIT : { color: 'ink' })}
      borderRadius="md"
      px="sm"
      py="xs"
      minW="96px"
      maxW="150px"
      transition="transform 160ms cubic-bezier(0.23,1,0.32,1), box-shadow 160ms ease, background-color 160ms ease"
      sx={{
        '@media (hover: hover) and (pointer: fine)': {
          '&:hover': { transform: 'scale(1.04)', boxShadow: 'md' },
        },
        '&:active': { transform: 'scale(0.98)' },
      }}
    >
      <Anchors />
      <HStack spacing="xs" minW={0}>
        {/* Fifteen, like the tree's, so a folder reads the same size
            in both places. */}
        <Box flexShrink={0} opacity={0.75}>
          <Folder size={15} aria-hidden />
        </Box>
        <Text fontSize="12px" fontWeight={600} noOfLines={1} color="inherit">
          {entry.name}
        </Text>
      </HStack>
      <Text fontSize="10px" mt="1px" {...(selected ? LIT_SUBTLE : { color: 'ink.faint' })}>
        {pluralize('file', entry.fileCount, true)}
        {entry.importedBy > 0 && ` · ${entry.importedBy} in`}
      </Text>
    </Surface>
  )
})

/**
 * A file on the ring.
 *
 * Round, and sized by how many files import it, so the load-bearing
 * ones in a folder are visible before you have read a single name.
 */
export const FileNode = memo(function FileNode({ data, selected }: NodeProps & { data: EntryNodeData }) {
  const { entry, isOpenInReader } = data
  const lit = selected || isOpenInReader

  return (
    <Box
      {...(lit ? LIT : RESTING)}
      borderWidth="1px"
      borderRadius="full"
      px="sm"
      py="4px"
      maxW="164px"
      boxShadow="xs"
      transition="transform 160ms cubic-bezier(0.23,1,0.32,1), box-shadow 160ms ease, background-color 160ms ease"
      sx={{
        '@media (hover: hover) and (pointer: fine)': {
          '&:hover': { transform: 'scale(1.04)', boxShadow: 'md' },
        },
        '&:active': { transform: 'scale(0.98)' },
      }}
    >
      <Anchors />
      <HStack spacing="xs" minW={0}>
        {/* The tree's own icon, not a stand-in for it. A file should
            not be a different thing on the map from the thing it is in
            the rail beside it, and the brand marks are most of how a
            repository is read at a glance. Dropped to ink when the
            card is lit, where the accent ground would swallow a dark
            lettermark. */}
        <FileIcon name={entry.name} inInk={lit} />
        <Text fontSize="11.5px" noOfLines={1} color="inherit">
          {entry.name}
        </Text>
        {entry.importedBy > 0 && (
          <Text fontFamily="mono" fontSize="10px" flexShrink={0} {...(lit ? LIT_SUBTLE : { color: 'ink.faint' })}>
            {entry.importedBy}
          </Text>
        )}
      </HStack>
    </Box>
  )
})

export const nodeTypes = {
  hub: HubNode,
  folder: FolderNode,
  file: FileNode,
}

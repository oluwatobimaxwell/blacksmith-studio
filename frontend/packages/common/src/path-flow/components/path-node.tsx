import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { Box, Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import type { PathNodeData } from '../utils/light-path'

/** Links join stops at their sides, left to right; the handles are only where they meet. */
const HANDLE = { opacity: 0, width: 1, height: 1, minWidth: 1, minHeight: 1, border: 'none' }

/**
 * One stop on the path, a card in the app's own colours. The flow is drawn
 * inside a dark panel, which holds these tokens to their dark values.
 */
export const PathNode = memo(function PathNode({ data }: NodeProps) {
  const { stop, isLit, reach } = data as PathNodeData
  const Icon = stop.icon
  const Meter = stop.meter
  return (
    <Box
      p="md"
      borderRadius="lg"
      borderWidth="1px"
      borderColor={isLit ? 'brand' : 'border.subtle'}
      bg={isLit ? 'brand.soft' : 'surface.paper'}
      transition="border-color 700ms ease, background-color 700ms ease"
    >
      <Handle type="target" position={Position.Left} style={HANDLE} isConnectable={false} />
      <Flex gap="sm" align="flex-start">
        <Flex
          boxSize="32px"
          flexShrink={0}
          align="center"
          justify="center"
          borderRadius="md"
          bg={isLit ? 'brand' : 'surface.subtle'}
          color={isLit ? 'brand.contrast' : 'ink.muted'}
          transition="background-color 700ms ease, color 700ms ease"
        >
          <Icon size={16} aria-hidden />
        </Flex>
        <Box minW={0}>
          <Text fontSize="16px" fontWeight={600} color="ink">
            {stop.title}
          </Text>
          <Text fontSize="14px" color="ink.muted" lineHeight="short">
            {stop.line}
          </Text>
        </Box>
      </Flex>
      {Meter && <Meter reach={reach} />}
      <Handle type="source" position={Position.Right} style={HANDLE} isConnectable={false} />
    </Box>
  )
})

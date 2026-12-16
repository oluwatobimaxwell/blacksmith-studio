import { Flex, Text } from '@blacksmith/ui-kit'
import type { PreviewPoint } from '../../utils/preview-points'

/** One thing a feature environment will do: its icon, and a line on it. */
export function PreviewPointRow({ point }: { point: PreviewPoint }) {
  return (
    <Flex gap="md" align="flex-start">
      <Flex
        align="center"
        justify="center"
        w="32px"
        h="32px"
        borderRadius="full"
        bg="accent.soft"
        color="accent.text"
        flexShrink={0}
      >
        {point.icon}
      </Flex>
      <Flex direction="column" gap="2px" minW={0}>
        <Text fontSize="14px" fontWeight={600} color="ink">
          {point.title}
        </Text>
        <Text fontSize="13px" color="ink.muted">
          {point.description}
        </Text>
      </Flex>
    </Flex>
  )
}

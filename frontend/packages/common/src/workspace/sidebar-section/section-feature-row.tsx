import type { ReactNode } from 'react'
import { Box, Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

export interface SectionFeature {
  icon: ReactNode
  label: string
  description: string
}

/** One row inside the info dialog — icon medallion + label + a tight
 *  blurb of what the user can do on that screen. Pure render. */
export function SectionFeatureRow({ icon, label, description }: SectionFeature) {
  return (
    <Flex gap="md" align="flex-start">
      <Flex
        align="center"
        justify="center"
        w="32px"
        h="32px"
        flexShrink={0}
        borderRadius="md"
        bg="surface.subtle"
        borderWidth="1px"
        borderColor="border.subtle"
        color="ink.muted"
      >
        {icon}
      </Flex>
      <Box flex={1} minW={0}>
        <Text fontSize="13px" fontWeight={600} color="ink" lineHeight="1.4">
          {label}
        </Text>
        <Text fontSize="13px" color="ink.muted" lineHeight="1.55" mt="3px">
          {description}
        </Text>
      </Box>
    </Flex>
  )
}

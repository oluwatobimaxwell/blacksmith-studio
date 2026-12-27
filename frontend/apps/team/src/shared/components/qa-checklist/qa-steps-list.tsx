import { Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

/** How to run a test case, numbered, one step to a row. */
export function QaStepsList({ steps }: { steps: string[] }) {
  return (
    <Flex as="ol" direction="column" gap="sm" listStyleType="none">
      {steps.map((step, index) => (
        <Flex as="li" key={`${index}-${step}`} gap="sm">
          <Text
            as="span"
            fontSize="14px"
            color="ink.faint"
            flexShrink={0}
            minW="16px"
            sx={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {index + 1}.
          </Text>
          <Text fontSize="14px" lineHeight="1.6" color="ink">
            {step}
          </Text>
        </Flex>
      ))}
    </Flex>
  )
}

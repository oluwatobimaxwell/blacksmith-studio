import { Box, Center, Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

/** How to run a test case, numbered, one step to a row, joined by a line so they read as one path. */
export function QaStepsList({ steps }: { steps: string[] }) {
  return (
    <Flex as="ol" direction="column" listStyleType="none">
      {steps.map((step, index) => (
        <Flex as="li" key={`${index}-${step}`} gap="sm" align="stretch">
          <Flex direction="column" align="center" flexShrink={0}>
            <Center
              boxSize="22px"
              borderRadius="full"
              borderWidth="1px"
              borderColor="border.strong"
              bg="surface.canvas"
            >
              <Text as="span" fontFamily="mono" fontSize="10.5px" fontWeight={600} color="ink.subtle">
                {index + 1}
              </Text>
            </Center>
            {index < steps.length - 1 && <Box w="1px" flex={1} minH="10px" bg="border.subtle" />}
          </Flex>
          <Text fontSize="13px" lineHeight="1.55" color="ink" pt="2px" pb={index < steps.length - 1 ? 'md' : 0}>
            {step}
          </Text>
        </Flex>
      ))}
    </Flex>
  )
}

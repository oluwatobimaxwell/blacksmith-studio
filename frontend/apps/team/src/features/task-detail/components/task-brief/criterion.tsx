import { Box } from '@chakra-ui/react'
import { Flex, Markdown, Text, useTextStyle } from '@blacksmith/ui-kit'

interface CriterionProps {
  index: number
  text: string
}

/** One condition, numbered. The numbers are what people quote back at
 *  each other in review, so they are part of the content. */
export function Criterion({ index, text }: CriterionProps) {
  const indexStyle = useTextStyle('criterionIndex')
  return (
    <Flex
      as="li"
      gap="md"
      px="lg"
      py="md"
      borderTop="1px solid"
      borderColor="border.subtle"
      transition="background-color 0.12s ease"
      _hover={{ bg: 'surface.subtle' }}
    >
      <Text
        as="span"
        fontFamily="mono"
        fontSize="11.5px"
        color="ink.faint"
        lineHeight="1.75"
        flexShrink={0}
        pt="1px"
        sx={indexStyle}
      >
        {String(index).padStart(2, '0')}
      </Text>
      <Box flex={1} minW={0} fontSize="14.5px" lineHeight="1.65" color="ink.subtle">
        <Markdown>{text}</Markdown>
      </Box>
    </Flex>
  )
}

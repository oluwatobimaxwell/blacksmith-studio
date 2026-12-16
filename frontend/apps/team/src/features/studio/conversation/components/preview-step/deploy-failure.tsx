import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'

interface Props {
  /** Where it stopped: "Building web". */
  where: string
  error: string
  /** The log's last lines, as the teammate read them. */
  tail: string
}

/** Where a deploy failed and why, with the log's last lines. */
export function DeployFailure({ where, error, tail }: Props) {
  return (
    <Flex direction="column" gap="xs">
      <Text fontSize="13px" fontWeight={500} color="danger">
        {where} failed
      </Text>
      {error && (
        <Text fontSize="12.5px" color="ink.muted" lineHeight="1.5">
          {error}
        </Text>
      )}
      {tail && (
        <Box
          as="pre"
          m={0}
          px="sm"
          py="xs"
          maxH="160px"
          overflow="auto"
          borderRadius="md"
          borderWidth="1px"
          borderColor="border.subtle"
          bg="surface.sunken"
          fontFamily="mono"
          fontSize="11.5px"
          lineHeight="1.6"
          color="ink.muted"
          whiteSpace="pre-wrap"
        >
          {tail}
        </Box>
      )}
    </Flex>
  )
}

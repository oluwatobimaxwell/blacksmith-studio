import { Box, Center, HStack, SimpleGrid } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import { DOT_GRID } from '../utils/dot-grid'
import type { DeskComputer } from '../utils/desk-computers'
import { AgentComputer } from './agent-computer'

interface Props {
  computers: DeskComputer[]
  headline: { figure: string; aside: string }
}

/** The workspace's agent computers on one desk, each drawn as a computer, with how many are in use under them. */
export function ComputerDesk({ computers, headline }: Props) {
  return (
    <Box
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="xl"
      bg="surface.subtle"
      sx={DOT_GRID}
      px="lg"
      pt="xl"
      pb="md"
    >
      <SimpleGrid columns={4} spacingX="sm" spacingY="lg">
        {computers.map((computer) => (
          <Center key={computer.key}>
            <AgentComputer computer={computer} />
          </Center>
        ))}
      </SimpleGrid>
      <HStack justify="space-between" align="baseline" mt="xl">
        <Text fontSize="20px" fontWeight={500} color="ink">
          {headline.figure}
        </Text>
        <Text fontSize="14px" color="ink.muted">
          {headline.aside}
        </Text>
      </HStack>
    </Box>
  )
}

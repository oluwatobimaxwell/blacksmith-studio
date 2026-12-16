import { SearchX } from 'lucide-react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { PaletteController } from '../hooks'

interface PaletteEmptyProps {
  controller: PaletteController
}

/**
 * Names the fence, because the fence is the answer.
 *
 * Search reaches the open project and nothing else, so "nothing" here
 * always means "nothing in this project" — saying which project is
 * what stops the reader concluding the thing does not exist at all.
 */
export function PaletteEmpty({ controller }: PaletteEmptyProps) {
  const where = controller.projectName ?? 'this project'

  return (
    <Flex direction="column" align="center" justify="center" textAlign="center" gap="md" py="xxl" px="xl" minH="240px">
      <Flex align="center" justify="center" boxSize="40px" borderRadius="lg" bg="surface.subtle" color="ink.faint">
        <SearchX size={19} strokeWidth={1.8} aria-hidden />
      </Flex>

      <Flex direction="column" gap="xs" maxW="340px">
        <Text fontSize="14px" fontWeight={500} color="ink" letterSpacing="snug">
          Nothing in {where}
        </Text>
        <Text fontSize="13px" color="ink.muted" lineHeight="1.6">
          Try fewer words. The index reads for meaning, so a plain description often lands better than exact wording.
        </Text>
      </Flex>
    </Flex>
  )
}

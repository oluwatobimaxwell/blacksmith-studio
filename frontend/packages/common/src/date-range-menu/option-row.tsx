import { Box, Flex } from '@chakra-ui/react'
import { Check } from 'lucide-react'
import { Text } from '@blacksmith/ui-kit'

interface OptionRowProps {
  label: string
  active: boolean
  onClick: () => void
}

export function OptionRow({ label, active, onClick }: OptionRowProps) {
  return (
    <Flex
      as="button"
      type="button"
      onClick={onClick}
      align="center"
      justify="space-between"
      gap="sm"
      px="sm"
      py="8px"
      borderRadius="md"
      bg={active ? 'surface.subtle' : 'transparent'}
      _hover={{ bg: 'surface.subtle' }}
      transition="background-color 100ms ease"
      aria-pressed={active}
    >
      <Text fontSize="13px" color="ink">
        {label}
      </Text>
      {active && (
        <Box color="ink" flexShrink={0} lineHeight="0">
          <Check size={15} aria-hidden />
        </Box>
      )}
    </Flex>
  )
}

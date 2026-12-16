import { Mail } from 'lucide-react'
import { Flex, Surface, Text } from '@blacksmith/ui-kit'

interface ContactStripProps {
  email: string
}

export function ContactStrip({ email }: ContactStripProps) {
  return (
    <Surface tone="subtle" size="lg">
      <Flex align="center" justify="space-between" gap="md" wrap="wrap">
        <Flex direction="column" gap="xs" flex={1} minW={0}>
          <Text fontSize="14.5px" color="ink" fontWeight={500}>
            Still stuck?
          </Text>
          <Text fontSize="13px" color="ink.muted">
            Email the team and we'll get back within one business day.
          </Text>
        </Flex>
        <Flex
          as="a"
          href={`mailto:${email}`}
          align="center"
          gap="xs"
          px="md"
          py="sm"
          borderRadius="md"
          bg="accent"
          color="surface.paper"
          fontSize="13px"
          fontWeight={500}
          cursor="pointer"
          transition="filter 0.15s ease"
          _hover={{ filter: 'brightness(0.95)' }}
          _focusVisible={{ outline: 'none', boxShadow: 'focus' }}
        >
          <Mail size={13} aria-hidden />
          {email}
        </Flex>
      </Flex>
    </Surface>
  )
}

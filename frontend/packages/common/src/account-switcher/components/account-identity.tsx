import { Box, Flex } from '@chakra-ui/react'
import { Avatar, ColorModeToggle, Text } from '@blacksmith/ui-kit'
import type { ColorModeChoice } from '../types'

interface AccountIdentityProps {
  email: string
  /** Left out when the account has none; the email leads instead. */
  name?: string
  photoUrl?: string
  onColorModeChange: (mode: ColorModeChoice) => void
}

/** Who you are signed in as, above signing out, with light or dark a
 *  click away. */
export function AccountIdentity({ email, name, photoUrl, onColorModeChange }: AccountIdentityProps) {
  return (
    <Flex align="center" gap="sm" px="md" pt="xs" pb="sm">
      <Avatar size="sm" name={name || email} src={photoUrl} flexShrink={0} />
      <Box flex="1" minW={0}>
        {name && (
          <Text fontSize="13.5px" fontWeight={600} color="ink" noOfLines={1} title={name}>
            {name}
          </Text>
        )}
        <Text fontSize="12px" color="ink.muted" noOfLines={1} title={email}>
          {email}
        </Text>
      </Box>
      <ColorModeToggle size="sm" variant="ghost" flexShrink={0} onModeChange={onColorModeChange} />
    </Flex>
  )
}

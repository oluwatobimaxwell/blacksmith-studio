import { Box, HStack, VStack } from '@chakra-ui/react'
import { Link } from 'react-router-dom'
import { Text } from '@blacksmith/ui-kit'
import { type AppActions, useAppLink } from '../../hooks'
import type { UploadedAppRow as Row } from '../../utils'
import { AppMark } from '@/shared/components/app-mark'
import { AppCardMenu } from '../shared/app-card-menu'

interface Props {
  app: Row
  actions: AppActions
}

/** One app this workspace uploaded, a line that opens its page: its mark, its name and what it is for, and its menu.
 *  A suspended one is dimmed and says so. */
export function UploadedAppRow({ app, actions }: Props) {
  const { outside } = app
  const link = useAppLink()(app.key)
  return (
    <HStack
      as={Link}
      to={link.to}
      state={link.state}
      spacing="sm"
      px="sm"
      py="sm"
      mx="-sm"
      borderRadius="md"
      opacity={outside.isSuspended ? 0.7 : 1}
      transition="background-color 0.15s ease"
      _hover={{ bg: 'surface.raised', textDecoration: 'none' }}
    >
      <AppMark icon={app.icon} logoUrl={app.logoUrl} label={`${app.label} logo`} />
      <VStack align="stretch" spacing="0" flex={1} minW={0}>
        <HStack spacing="xs" minW={0}>
          <Text fontSize="14px" fontWeight={500} noOfLines={1}>
            {app.label}
          </Text>
          {outside.isInDevelopment && (
            <Text as="span" fontSize="12px" color="ink.faint" flexShrink={0}>
              In development
            </Text>
          )}
          {outside.isSuspended && (
            <Text as="span" fontSize="12px" color="ink.faint" flexShrink={0}>
              Suspended
            </Text>
          )}
        </HStack>
        <Text fontSize="12.5px" color="ink.muted" noOfLines={1}>
          {app.hint}
        </Text>
      </VStack>
      <Box onClick={(event) => event.preventDefault()}>
        <AppCardMenu label={app.label} outside={outside} actions={actions} />
      </Box>
    </HStack>
  )
}

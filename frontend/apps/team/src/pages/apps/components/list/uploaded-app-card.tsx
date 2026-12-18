import { Box, HStack, VStack } from '@chakra-ui/react'
import { Badge, ListRow, Text } from '@blacksmith/ui-kit'
import { type AppActions, useAppLink } from '../../hooks'
import type { UploadedAppRow } from '../../utils'
import { AppMark } from '../shared/app-mark'
import { AppCardMenu } from '../shared/app-card-menu'

interface Props {
  app: UploadedAppRow
  actions: AppActions
}

/** One app this workspace uploaded: its icon, name and version, what it is for, whether it is reviewed or suspended,
 *  and its menu. */
export function UploadedAppCard({ app, actions }: Props) {
  const { outside } = app
  const link = useAppLink()(app.key)
  return (
    <ListRow to={link.to} state={link.state} isDimmed={outside.isSuspended}>
      <VStack align="stretch" spacing="md">
        <HStack justify="space-between" align="flex-start">
          <AppMark icon={app.icon} logoUrl={app.logoUrl} label={`${app.label} logo`} />
          <Box onClick={(event) => event.preventDefault()}>
            <AppCardMenu label={app.label} outside={outside} actions={actions} />
          </Box>
        </HStack>
        <VStack align="stretch" spacing="2px">
          <HStack spacing="sm" minW={0}>
            <Text fontSize="14px" fontWeight={600} noOfLines={1}>
              {app.label}
            </Text>
            <Text variant="mono" fontSize="11.5px" color="ink.faint" flexShrink={0}>
              {outside.version}
            </Text>
          </HStack>
          <Text fontSize="12.5px" color="ink.muted" noOfLines={2}>
            {app.hint}
          </Text>
        </VStack>
        <HStack spacing="xs">
          {outside.isSuspended && <Badge intent="warning">Suspended</Badge>}
          {!outside.isReviewed && <Badge intent="neutral">Not reviewed</Badge>}
        </HStack>
      </VStack>
    </ListRow>
  )
}

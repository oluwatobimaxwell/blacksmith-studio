import { Box, HStack } from '@chakra-ui/react'
import { Badge, RowItem } from '@blacksmith/ui-kit'
import type { AppActions } from '../hooks'
import type { AppRow } from '../utils'
import { AppRowMenu } from './app-row-menu'

interface Props {
  app: AppRow
  /** What can be done to an uploaded app; none on a list of built-ins. */
  actions?: AppActions
}

/** One app: its icon, its name and what it is for, and whether it ships with Studio; an uploaded one also its
 *  version, whether it is reviewed or suspended, and its actions. */
export function AppRowItem({ app, actions }: Props) {
  const { outside } = app
  return (
    <HStack spacing="md" px="lg" py="sm">
      <Box color="ink.muted" flexShrink={0} w="16px">
        {app.icon}
      </Box>
      <RowItem
        flex={1}
        minW={0}
        title={app.label}
        subtitle={outside ? `${app.hint} · ${outside.version}` : app.hint}
        titleSize="14px"
        subtitleSize="12.5px"
        end={
          <HStack spacing="sm">
            {app.isBuiltIn && <Badge intent="neutral">Built in</Badge>}
            {outside?.isSuspended && <Badge intent="warning">Suspended</Badge>}
            {outside && !outside.isReviewed && <Badge intent="neutral">Not reviewed</Badge>}
            {outside && actions && <AppRowMenu label={app.label} outside={outside} actions={actions} />}
          </HStack>
        }
      />
    </HStack>
  )
}

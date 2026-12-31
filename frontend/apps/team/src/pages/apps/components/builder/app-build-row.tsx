import { HStack, VStack } from '@chakra-ui/react'
import { Hammer } from 'lucide-react'
import type { AppBuild } from '@blacksmith/api'
import { Button, Text } from '@blacksmith/ui-kit'
import { PublishAppButton } from '@/features/app-builder'
import { AppMark } from '@/shared/components/app-mark'

interface Props {
  workspaceId: string
  build: AppBuild
  onOpen: () => void
  isOpening: boolean
}

/** One app being built: its name and id, the project it is built in, opening it in a new code chat there, and
 *  publishing it once it has code. */
export function AppBuildRow({ workspaceId, build, onOpen, isOpening }: Props) {
  return (
    <HStack spacing="sm" py="sm">
      <AppMark icon={<Hammer size={16} aria-hidden />} logoUrl={build.logo_url} />
      <VStack align="stretch" spacing="0" flex={1} minW={0}>
        <Text fontSize="14px" fontWeight={500} noOfLines={1}>
          {build.name}
        </Text>
        <Text fontSize="12.5px" color="ink.muted" noOfLines={1}>
          {`In ${build.made_in.name}`}
          {!build.has_code && ', no code yet'}
        </Text>
      </VStack>
      <Button variant="subtle" size="xs" onClick={onOpen} isDisabled={isOpening}>
        Open in builder
      </Button>
      {build.has_code && (
        <PublishAppButton
          workspaceId={workspaceId}
          app={build}
          trigger={(open) => (
            <Button variant="subtle" size="xs" onClick={open}>
              Publish
            </Button>
          )}
        />
      )}
    </HStack>
  )
}

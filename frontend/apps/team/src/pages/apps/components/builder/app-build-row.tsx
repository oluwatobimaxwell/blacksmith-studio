import { HStack, VStack } from '@chakra-ui/react'
import { Hammer } from 'lucide-react'
import type { AppBuild } from '@blacksmith/api'
import { Button, Text } from '@blacksmith/ui-kit'
import { AppMark } from '@/shared/components/app-mark'

interface Props {
  build: AppBuild
  onOpen: () => void
  isOpening: boolean
}

/** One app being built: its name and id, the project it is built in, and opening it in a new code chat there. */
export function AppBuildRow({ build, onOpen, isOpening }: Props) {
  return (
    <HStack spacing="sm" py="sm">
      <AppMark icon={<Hammer size={16} aria-hidden />} />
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
    </HStack>
  )
}

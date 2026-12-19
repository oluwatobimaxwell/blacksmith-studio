import { HStack, VStack } from '@chakra-ui/react'
import { FileArchive } from 'lucide-react'
import { Progress, Text } from '@blacksmith/ui-kit'
import { AppMark } from '@/shared/components/app-mark'

interface Props {
  fileName: string
}

/** While the bundle goes to storage and Studio reads it. */
export function InstallerChecking({ fileName }: Props) {
  return (
    <VStack align="stretch" spacing="md" py="lg">
      <HStack spacing="md">
        <AppMark icon={<FileArchive size={18} aria-hidden />} />
        <VStack align="stretch" spacing="2px" minW={0}>
          <Text fontWeight={500} color="ink" noOfLines={1}>
            {fileName}
          </Text>
          <Text variant="muted" fontSize="sm">
            Uploading and reading its manifest
          </Text>
        </VStack>
      </HStack>
      <Progress size="xs" isIndeterminate borderRadius="full" />
    </VStack>
  )
}

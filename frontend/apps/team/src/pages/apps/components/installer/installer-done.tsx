import { VStack } from '@chakra-ui/react'
import { CheckCircle2 } from 'lucide-react'
import { Text } from '@blacksmith/ui-kit'
import { AppMark } from '@/shared/components/app-mark'

interface Props {
  name: string
}

/** The app is added: where to find it now. */
export function InstallerDone({ name }: Props) {
  return (
    <VStack spacing="md" py="lg" textAlign="center">
      <AppMark icon={<CheckCircle2 size={22} aria-hidden />} size="lg" />
      <Text variant="muted" fontSize="sm" maxW="sm">
        {name} shows in the + menu of the projects it is on for. Its page has what it adds and asks for.
      </Text>
    </VStack>
  )
}

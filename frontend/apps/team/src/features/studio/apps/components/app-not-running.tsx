import { Center } from '@chakra-ui/react'
import { TerminalSquare } from 'lucide-react'
import { EmptyState, Text } from '@blacksmith/ui-kit'

interface Props {
  name: string
  developer: string
}

/** A dev install's tab while `blacksmith-apps dev` is not running on its developer's machine. */
export function AppNotRunning({ name, developer }: Props) {
  return (
    <Center h="full" bg="surface.canvas">
      <EmptyState
        icon={<TerminalSquare />}
        title={`${name} is not running`}
        description={
          <>
            This app runs from {developer}'s machine. Run{' '}
            <Text as="span" variant="mono">
              blacksmith-apps dev
            </Text>{' '}
            there to open it.
          </>
        }
      />
    </Center>
  )
}

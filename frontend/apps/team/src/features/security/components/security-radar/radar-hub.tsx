import { GitBranch } from 'lucide-react'
import { Center } from '@chakra-ui/react'
import { Tooltip } from '@blacksmith/ui-kit'
import { clickHere, HUB_RADIUS } from '../../utils'

interface Props {
  repository: string
  onClear: () => void
}

/** The repository, at the centre where the sweep turns from. Picking it shows the threats across the project. */
export function RadarHub({ repository, onClear }: Props) {
  const size = `${HUB_RADIUS * 100}%`
  return (
    <Tooltip label={`${repository}: every threat`} openDelay={150}>
      <Center
        as="button"
        aria-label="Show threats across the project"
        position="absolute"
        left="50%"
        top="50%"
        w={size}
        h={size}
        transform="translate(-50%, -50%)"
        borderRadius="full"
        bg="surface.paper"
        borderWidth="1px"
        borderColor="border"
        boxShadow="md"
        color="ink.muted"
        zIndex={1}
        transition="color 160ms ease"
        _hover={{ color: 'ink' }}
        _focusVisible={{ outline: '2px solid', outlineColor: 'brand', outlineOffset: '2px' }}
        onClick={clickHere(onClear)}
      >
        <GitBranch size={20} />
      </Center>
    </Tooltip>
  )
}

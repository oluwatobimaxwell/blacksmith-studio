import { Box } from '@chakra-ui/react'
import { artifactMark } from '@blacksmith/common/docs-screen'
import { Spinner } from '@blacksmith/ui-kit'
import { LauncherMenuRow } from './launcher-menu-row'

interface Props {
  format: string
  isMaking: boolean
  isWaiting: boolean
  onMake: () => void
}

/** A new artifact of one type, as a line of the "+" menu, turning while it is being made. */
export function LauncherNewRow({ format, isMaking, isWaiting, onMake }: Props) {
  const mark = artifactMark(format)
  return (
    <LauncherMenuRow
      icon={isMaking ? <Spinner size="xs" /> : <Box as={mark.icon} boxSize="15px" color={mark.color} />}
      label={isMaking ? 'Creating…' : `New ${mark.label.toLowerCase()}`}
      onClick={onMake}
      isDisabled={isMaking || isWaiting}
      isBusy={isMaking}
    />
  )
}

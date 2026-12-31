import { Play } from 'lucide-react'
import { Button } from '@blacksmith/ui-kit'
import { useStartAppHere, type RunHere } from '../hooks/use-start-app-here'

interface Props {
  runHere: RunHere
}

/** Starts a dev install's app in the chat its tab is open in, waking the chat when it has ended. */
export function StartAppHereButton({ runHere }: Props) {
  const app = useStartAppHere(runHere)
  return (
    <Button variant="primary" leftIcon={<Play size={14} aria-hidden />} onClick={app.start} isLoading={app.isStarting}>
      Start app (dev)
    </Button>
  )
}

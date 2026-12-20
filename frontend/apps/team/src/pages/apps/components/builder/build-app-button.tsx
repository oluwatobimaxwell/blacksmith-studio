import { Hammer } from 'lucide-react'
import { Button } from '@blacksmith/ui-kit'

/** Opens the form that starts a new app built in Studio. */
export function BuildAppButton({ onBuild }: { onBuild: () => void }) {
  return (
    <Button variant="secondary" size="sm" leftIcon={<Hammer size={15} aria-hidden />} onClick={onBuild}>
      Build an app
    </Button>
  )
}

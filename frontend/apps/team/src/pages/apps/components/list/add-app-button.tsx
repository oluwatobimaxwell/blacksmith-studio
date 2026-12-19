import { Plus } from 'lucide-react'
import { Button } from '@blacksmith/ui-kit'

interface Props {
  onAdd: () => void
}

/** Opens the installer, which adds an app to the workspace. */
export function AddAppButton({ onAdd }: Props) {
  return (
    <Button variant="primary" size="sm" leftIcon={<Plus size={15} aria-hidden />} onClick={onAdd}>
      Add app
    </Button>
  )
}

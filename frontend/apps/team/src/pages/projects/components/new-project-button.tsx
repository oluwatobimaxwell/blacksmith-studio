import { Plus } from 'lucide-react'
import { Button } from '@blacksmith/ui-kit'

/** Starting a project: small in the page's header, full size in an empty state, as on every other page. */
export function NewProjectButton({ onClick, isSmall = false }: { onClick: () => void; isSmall?: boolean }) {
  return (
    <Button
      variant="primary"
      size={isSmall ? 'sm' : undefined}
      leftIcon={<Plus size={isSmall ? 14 : 16} aria-hidden />}
      onClick={onClick}
    >
      New project
    </Button>
  )
}

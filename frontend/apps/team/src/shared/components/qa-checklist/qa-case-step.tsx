import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button, Tooltip } from '@blacksmith/ui-kit'
import type { QaCaseLink } from '@blacksmith/api'

interface Props {
  link: QaCaseLink | null
  label: string
  direction: 'previous' | 'next'
  onSelectCase: (caseId: string) => void
}

/** One way along the checklist, naming the case it leads to on hover. Off at either end. */
export function QaCaseStep({ link, label, direction, onSelectCase }: Props) {
  return (
    <Tooltip label={link?.title} isDisabled={!link} openDelay={300}>
      <Button
        size="sm"
        variant="ghost"
        leftIcon={direction === 'previous' ? <ChevronLeft size={14} aria-hidden /> : undefined}
        rightIcon={direction === 'next' ? <ChevronRight size={14} aria-hidden /> : undefined}
        isDisabled={!link}
        onClick={() => link && onSelectCase(link.id)}
      >
        {label}
      </Button>
    </Tooltip>
  )
}

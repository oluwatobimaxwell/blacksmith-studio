import { ArrowRight } from 'lucide-react'
import { Button } from '@blacksmith/ui-kit'

/** Under a card that lists only its first few: the way to all of them, saying how many there are. */
export function SeeAllButton({ count, onClick }: { count: number; onClick: () => void }) {
  return (
    <Button
      variant="ghost"
      size="sm"
      alignSelf="flex-start"
      mt="sm"
      ml="-sm"
      rightIcon={<ArrowRight size={13} aria-hidden />}
      onClick={onClick}
    >
      See all {count}
    </Button>
  )
}

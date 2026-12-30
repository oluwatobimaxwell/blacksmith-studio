import { Check } from 'lucide-react'
import { Center } from '@chakra-ui/react'

/** The mark beside an option once a question is answered: a brand tick on the one chosen, an empty ring on the rest. */
export function ChoiceMark({ isChosen }: { isChosen: boolean }) {
  return (
    <Center
      as="span"
      boxSize="16px"
      flexShrink={0}
      borderRadius="full"
      bg={isChosen ? 'brand' : 'transparent'}
      borderWidth={isChosen ? 0 : '1px'}
      borderColor="border"
      color="brand.contrast"
    >
      {isChosen && <Check size={10} strokeWidth={3} aria-hidden />}
    </Center>
  )
}

import type { LucideIcon } from 'lucide-react'
import { Box } from '@chakra-ui/react'

/** A pick that is not a person (anyone, unassigned), by its icon, the size of a person's face beside it. */
export function MemberFilterIcon({ icon: Icon, size = 14 }: { icon: LucideIcon; size?: number }) {
  return (
    <Box
      as="span"
      display="inline-flex"
      alignItems="center"
      justifyContent="center"
      boxSize="18px"
      flexShrink={0}
      color="ink.faint"
    >
      <Icon size={size} aria-hidden strokeWidth={2} />
    </Box>
  )
}

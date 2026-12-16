import { ArrowRight } from 'lucide-react'
import { Box } from '@chakra-ui/react'

/** A branch and the one it merges into, on one line: `agent/747efb7c → main`. */
export function BranchFlow({ branch, base }: { branch: string; base: string | null }) {
  return (
    <>
      {branch}
      {base && (
        <Box as="span" color="ink.muted">
          <Box as="span" display="inline-flex" verticalAlign="middle" mx="6px" color="ink.faint">
            <ArrowRight size={12} aria-label="into" />
          </Box>
          {base}
        </Box>
      )}
    </>
  )
}

import { Navigate } from 'react-router-dom'
import { Box } from '@chakra-ui/react'
import { Skeleton } from '@blacksmith/ui-kit'
import { useTicketStudioHref } from './hooks/use-ticket-studio-href'

/** A ticket, at its own address and its old studio one: the reader's chat that worked it, on the ticket, or a new chat
 *  with the ticket waiting in the composer when none of theirs has. */
export default function TaskStudioPage() {
  const href = useTicketStudioHref()
  if (href) return <Navigate to={href} replace />
  return (
    <Box p="lg">
      <Skeleton height="420px" borderRadius="md" />
    </Box>
  )
}

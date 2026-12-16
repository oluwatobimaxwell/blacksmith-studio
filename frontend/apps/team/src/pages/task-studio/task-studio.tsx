import { Navigate } from 'react-router-dom'
import { Box } from '@chakra-ui/react'
import { Skeleton } from '@blacksmith/ui-kit'
import { useTicketStudioHref } from './hooks/use-ticket-studio-href'

/** A ticket's work, kept at its old address: the studio on the chat that worked it, or with the ticket waiting in the
 *  composer when none has. */
export default function TaskStudioPage() {
  const href = useTicketStudioHref()
  if (href) return <Navigate to={href} replace />
  return (
    <Box p="lg">
      <Skeleton height="420px" borderRadius="md" />
    </Box>
  )
}

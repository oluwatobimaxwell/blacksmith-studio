import { Text } from '@blacksmith/ui-kit'
import { useTicketDrawer } from '../hooks/use-ticket-drawer'

interface Props {
  taskId: string
  code: string
}

/** A ticket's code that opens the ticket in the drawer over the page. Just the code when the ticket is not known. */
export function TicketCodeLink({ taskId, code }: Props) {
  const drawer = useTicketDrawer()
  if (!taskId) return <>{code}</>
  return (
    <Text
      as="button"
      fontSize="inherit"
      color="inherit"
      fontFamily="inherit"
      aria-label={`Open ${code}`}
      onClick={() => drawer.open(taskId)}
      _hover={{ color: 'ink', textDecoration: 'underline' }}
      _focusVisible={{ outline: '2px solid', outlineColor: 'border.focus', outlineOffset: '2px', borderRadius: 'xs' }}
    >
      {code}
    </Text>
  )
}

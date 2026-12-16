import { forwardRef } from '@chakra-ui/react'
import { Button, type ButtonProps } from '../../atoms/button'

/** An action at a chat card's foot: a small pill, quiet by default, `variant="primary"` for the one that goes ahead. */
export const ChatCardAction = forwardRef<ButtonProps, 'button'>(function ChatCardAction(props, ref) {
  return <Button ref={ref} variant="secondary" size="xs" borderRadius="full" px="sm" {...props} />
})

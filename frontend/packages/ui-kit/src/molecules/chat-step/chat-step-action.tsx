import { forwardRef } from '@chakra-ui/react'
import { Button, type ButtonProps } from '../../atoms/button'

/** An action at a chat step's end: a small quiet word that shows on hover. */
export const ChatStepAction = forwardRef<ButtonProps, 'button'>(function ChatStepAction(props, ref) {
  return <Button ref={ref} variant="subtle" size="xs" h="22px" px="6px" fontSize="12px" fontWeight={500} {...props} />
})

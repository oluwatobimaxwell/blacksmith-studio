import { forwardRef, type ReactNode } from 'react'
import { Button, type ButtonProps } from '@blacksmith/ui-kit'

interface Props extends Omit<ButtonProps, 'leftIcon' | 'children'> {
  icon: ReactNode
  /** Beside the icon; the button is the icon alone without it. */
  label?: ReactNode
}

/** A labelled tool in the composer's tray, as quiet as the tray's icons: the quick actions, the working style, the
 *  session's usage. */
export const TrayButton = forwardRef<HTMLButtonElement, Props>(function TrayButton({ icon, label, ...rest }, ref) {
  return (
    <Button
      ref={ref}
      variant="ghost"
      size="sm"
      borderRadius="lg"
      leftIcon={<>{icon}</>}
      iconSpacing={label ? '6px' : 0}
      color="ink.muted"
      fontSize="12px"
      fontWeight={500}
      {...rest}
    >
      {label}
    </Button>
  )
})

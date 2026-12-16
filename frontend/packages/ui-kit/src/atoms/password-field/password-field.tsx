import { IconButton } from '@chakra-ui/react'
import { Eye, EyeOff } from 'lucide-react'
import { forwardRef, useState } from 'react'
import { TextField, type TextFieldProps } from '../text-field'

export type PasswordFieldProps = Omit<TextFieldProps, 'type' | 'rightElement'>

/**
 * A `TextField` configured for passwords with a built-in show/hide toggle.
 * Composes on top of `TextField` — pass any `leftIcon`, `label`, `error`, etc.
 */
export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(function PasswordField(props, ref) {
  const [show, setShow] = useState(false)

  return (
    <TextField
      ref={ref}
      type={show ? 'text' : 'password'}
      rightElement={
        <IconButton
          aria-label={show ? 'Hide password' : 'Show password'}
          icon={show ? <EyeOff size={16} /> : <Eye size={16} />}
          onClick={() => setShow((s) => !s)}
          variant="ghost"
          size="sm"
          color="ink.muted"
          _hover={{ color: 'ink', bg: 'transparent' }}
          tabIndex={-1}
        />
      }
      {...props}
    />
  )
})

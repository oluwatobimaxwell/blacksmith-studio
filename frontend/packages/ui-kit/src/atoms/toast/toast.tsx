import { useTheme, useToast as useChakraToast, type UseToastOptions } from '@chakra-ui/react'
import { X } from 'lucide-react'
import { type ReactNode } from 'react'
import { Alert, type AlertIntent } from '../alert'
import { IconButton } from '../icon-button'

export interface ToastOptions extends Omit<
  UseToastOptions,
  'status' | 'render' | 'colorScheme' | 'variant' | 'title' | 'description'
> {
  intent?: AlertIntent
  title?: ReactNode
  description?: ReactNode
}

export function useToast() {
  // The theme's `toast` layer style (frosted under forge, absent in
  // classic), through `sx` so it outranks the alert's own fill.
  const frost = useTheme().layerStyles?.toast
  const chakraToast = useChakraToast({
    position: 'top-right',
    duration: 3500,
    isClosable: true,
  })

  function toast(options: ToastOptions) {
    const { intent = 'info', title, description, isClosable = true, ...rest } = options
    return chakraToast({
      ...rest,
      render: ({ onClose }) => (
        <Alert
          intent={intent}
          title={title}
          sx={frost}
          action={
            isClosable && (
              <IconButton
                aria-label="Dismiss"
                icon={<X size={14} />}
                size="xs"
                variant="ghost"
                color="inherit"
                onClick={onClose}
              />
            )
          }
        >
          {description}
        </Alert>
      ),
    })
  }

  toast.close = chakraToast.close
  toast.closeAll = chakraToast.closeAll
  toast.isActive = chakraToast.isActive

  return toast
}

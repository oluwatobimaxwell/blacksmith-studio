import {
  Alert as ChakraAlert,
  AlertDescription,
  AlertTitle,
  Box,
  type AlertProps as ChakraAlertProps,
} from '@chakra-ui/react'
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react'
import { type ComponentType, type ReactNode } from 'react'

export type AlertIntent = 'info' | 'success' | 'warning' | 'danger'

interface IconComponentProps {
  size: number
  strokeWidth: number
}

const intentIcons: Record<AlertIntent, ComponentType<IconComponentProps>> = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: AlertCircle,
}

export interface AlertProps extends Omit<ChakraAlertProps, 'variant' | 'colorScheme' | 'status' | 'title'> {
  intent?: AlertIntent
  title?: ReactNode
  children?: ReactNode
  hideIcon?: boolean
  /** A small control at its end, such as a copy button. */
  action?: ReactNode
}

export function Alert({ intent = 'info', title, children, hideIcon = false, action, ...rest }: AlertProps) {
  const Icon = intentIcons[intent]
  return (
    <ChakraAlert variant={intent} {...rest}>
      {!hideIcon && (
        <Box me="10px" mt="1px" display="flex" color="inherit" flexShrink={0}>
          <Icon size={16} strokeWidth={2.2} />
        </Box>
      )}
      <Box flex={1} minW={0}>
        {title && <AlertTitle>{title}</AlertTitle>}
        {children && <AlertDescription>{children}</AlertDescription>}
      </Box>
      {action && (
        <Box ms="sm" mt="-2px" flexShrink={0}>
          {action}
        </Box>
      )}
    </ChakraAlert>
  )
}

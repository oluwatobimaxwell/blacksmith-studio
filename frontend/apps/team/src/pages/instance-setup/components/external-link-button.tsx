import type { ReactNode } from 'react'
import { ExternalLink } from 'lucide-react'
import { Button, type ButtonProps } from '@blacksmith/ui-kit'

interface Props extends Omit<ButtonProps, 'as' | 'rightIcon'> {
  href: string
  children: ReactNode
}

/** A button that opens another site, such as a provider's console, in a new tab. */
export function ExternalLinkButton({ href, children, size = 'sm', ...rest }: Props) {
  return (
    <Button
      as="a"
      href={href}
      target="_blank"
      rel="noreferrer"
      variant="secondary"
      size={size}
      rightIcon={<ExternalLink size={size === 'sm' ? 13 : 14} aria-hidden />}
      {...rest}
    >
      {children}
    </Button>
  )
}

import type { ReactNode } from 'react'
import { Alert, CopyButton } from '@blacksmith/ui-kit'

interface FailureAlertProps {
  /** What the copy button copies: the error as it is shown. */
  copied: string
  children: ReactNode
}

/** Why a deploy or a build failed, with a button that copies it. */
export function FailureAlert({ copied, children }: FailureAlertProps) {
  return (
    <Alert intent="danger" title="Why it failed" action={<CopyButton value={copied} label="Copy the error" />}>
      {children}
    </Alert>
  )
}

import { ArrowUpRight } from 'lucide-react'
import { Button, type ButtonProps } from '@blacksmith/ui-kit'
import type { WorkspaceSetupFormModel } from '../hooks'
import { handoffLabel } from '../utils'

interface Props extends Omit<ButtonProps, 'children'> {
  setup: WorkspaceSetupFormModel
  /** What it says when the workspace is created here. */
  label: string
}

/** Creates the workspace, or says where the picked kind continues when another app sets it up. */
export function WorkspaceSubmitButton({ setup, label, size, ...rest }: Props) {
  return (
    <Button
      type="submit"
      variant="primary"
      size={size}
      isLoading={setup.isCreating}
      rightIcon={setup.elsewhere ? <ArrowUpRight size={size === 'sm' ? 14 : 16} /> : undefined}
      {...rest}
    >
      {setup.elsewhere ? handoffLabel(setup.elsewhere.host) : label}
    </Button>
  )
}

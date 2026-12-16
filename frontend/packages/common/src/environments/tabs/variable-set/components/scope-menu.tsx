import { ChevronDown } from 'lucide-react'
import { ActionMenu, Button } from '@blacksmith/ui-kit'
import type { VariableFormModel } from '../../../../variables/hooks/use-variable-form'
import { ScopeOptionLabel } from './scope-option-label'

/** Where the variable being added goes, picked from a menu that says who reads each. */
export function ScopeMenu({ form }: { form: VariableFormModel }) {
  return (
    <ActionMenu
      placement="bottom-end"
      trigger={
        <Button
          variant="subtle"
          size="sm"
          rightIcon={<ChevronDown size={13} aria-hidden />}
          aria-label="Where it applies"
          flexShrink={0}
        >
          {form.scope.label}
        </Button>
      }
      items={form.scopes.map((scope) => ({
        label: <ScopeOptionLabel scope={scope} isChosen={scope.value === form.scope.value} />,
        onClick: () => form.setScope(scope.value),
      }))}
    />
  )
}

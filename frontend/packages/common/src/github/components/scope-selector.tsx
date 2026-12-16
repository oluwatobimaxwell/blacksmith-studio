import { ActionMenu, Skeleton } from '@blacksmith/ui-kit'
import type { ScopeOption } from '../hooks/use-github-scopes'
import { AddOrganisationRow } from './add-organisation-row'
import { ScopeRow } from './scope-row'
import { ScopeTriggerButton } from './scope-trigger-button'

interface ScopeSelectorProps {
  scope: ScopeOption | null
  scopes: ScopeOption[]
  isLoading: boolean
  onChange: (scope: ScopeOption) => void
  /** Where to put Blacksmith on another organisation, which is what
   *  makes it appear here. Offered at the foot of the list when given. */
  addOrganisationUrl?: string
}

/**
 * Vercel-style scope dropdown sitting above the search input. Switches
 * the picker between the user's personal account and any GitHub org
 * they belong to. Avatar + login render in both the trigger and the
 * menu items so the selection is recognisable at a glance.
 */
export function ScopeSelector({ scope, scopes, isLoading, onChange, addOrganisationUrl }: ScopeSelectorProps) {
  if (isLoading || !scope) return <Skeleton h="36px" borderRadius="md" />

  return (
    <ActionMenu
      trigger={<ScopeTriggerButton scope={scope} />}
      items={[
        ...scopes.map((s) => ({
          label: <ScopeRow scope={s} isSelected={s.login === scope.login} />,
          onClick: () => onChange(s),
        })),
        ...(addOrganisationUrl
          ? [
              {
                label: <AddOrganisationRow />,
                onClick: () => window.open(addOrganisationUrl, '_blank', 'noopener'),
              },
            ]
          : []),
      ]}
      // `popover` (1500) sits above Chakra's `modal` layer (1400), so
      // the menu list stays visible when the picker is opened inside a
      // modal. Default MenuList z-index is unset and ends up rendered
      // behind the modal overlay.
      listProps={{ minW: '260px', zIndex: 'popover' }}
    />
  )
}

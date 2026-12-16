import { ChevronDown, Link2, Plus } from 'lucide-react'
import { ActionMenu, Button, type ActionMenuItem } from '@blacksmith/ui-kit'
import type { EnvironmentServersModel } from '../hooks/use-environment-servers'
import { ServerChoiceLabel } from './server-choice-label'

interface Props {
  servers: EnvironmentServersModel
  /** Large in an empty state, its one way in. */
  isLarge?: boolean
}

/** Adding a server to the environment: linking a new one, for the workspace's owners and admins, or, while it has
 *  none, sharing servers linked already, which a server's one runner allows. */
export function AddServerButton({ servers, isLarge = false }: Props) {
  if (!servers.canAddServer) return null
  const size = isLarge ? 'md' : 'sm'
  const icon = <Plus size={isLarge ? 16 : 14} aria-hidden />
  if (servers.choices.length === 0) {
    return (
      <Button size={size} variant="primary" leftIcon={icon} onClick={servers.addServer}>
        Add a server
      </Button>
    )
  }
  const items: ActionMenuItem[] = [
    ...(servers.canLinkServer
      ? [{ label: 'Link a new server', icon: <Link2 size={13} aria-hidden />, onClick: servers.addServer }]
      : []),
    {
      groupTitle: 'Use servers linked already',
      items: servers.choices.map((choice) => ({
        label: <ServerChoiceLabel choice={choice} />,
        onClick: () => servers.share(choice.id),
      })),
    },
  ]
  return (
    <ActionMenu
      placement={isLarge ? 'bottom' : 'bottom-end'}
      trigger={
        <Button size={size} variant="primary" leftIcon={icon} rightIcon={<ChevronDown size={14} aria-hidden />}>
          Add a server
        </Button>
      }
      items={items}
    />
  )
}

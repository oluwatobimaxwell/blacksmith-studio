import pluralize from 'pluralize'
import { LayoutGrid, Plus, X } from 'lucide-react'
import type { ProjectSession } from '@blacksmith/api'
import { ActionMenu, Button, IconButton, Text, Tooltip } from '@blacksmith/ui-kit'
import { DetailRow } from '../../screen/components/details/detail-row'
import { DetailRows } from '../../screen/components/details/detail-rows'
import { DetailSection } from '../../screen/components/details/detail-section'
import { useChatApps } from '../hooks/use-chat-apps'

/** The Studio apps the agent works on in this chat, beside the repository, a row each; owners and admins add one from
 *  the workspace's own and take one off. Shown to others only once the chat works on an app. */
export function AppsSection({ session }: { session: ProjectSession }) {
  const chat = useChatApps(session)
  const count = chat.apps.length
  if (!chat.canManage && count === 0) return null
  return (
    <DetailSection
      id="apps"
      label="Apps"
      summary={count ? pluralize('app', count, true) : 'None'}
      action={
        chat.choices.length > 0 && (
          <ActionMenu
            placement="bottom-end"
            listProps={{ minW: '220px' }}
            trigger={
              <Button variant="subtle" size="xs" leftIcon={<Plus size={12} aria-hidden />} isDisabled={chat.isPending}>
                Add
              </Button>
            }
            items={chat.choices.map((app) => ({
              icon: <LayoutGrid size={15} aria-hidden />,
              label: app.name,
              onClick: () => chat.add(app.id),
            }))}
          />
        )
      }
    >
      <DetailRows>
        {chat.apps.map((app) => (
          <DetailRow
            key={app.id}
            icon={<LayoutGrid size={15} />}
            meta={
              chat.canManage && (
                <Tooltip label="Stop working on this app" openDelay={300}>
                  <IconButton
                    aria-label={`Stop working on ${app.name}`}
                    icon={<X size={14} aria-hidden />}
                    size="xs"
                    variant="ghost"
                    isDisabled={chat.isPending}
                    onClick={() => chat.remove(app.id)}
                  />
                </Tooltip>
              )
            }
          >
            {app.name}
          </DetailRow>
        ))}
        {count === 0 && (
          <DetailRow icon={<LayoutGrid size={15} />} isMuted>
            None yet
          </DetailRow>
        )}
      </DetailRows>
      {count === 0 && (
        <Text fontSize="11.5px" color="ink.faint">
          Add one of the workspace's apps for the agent to work on its code beside the repository.
        </Text>
      )}
    </DetailSection>
  )
}

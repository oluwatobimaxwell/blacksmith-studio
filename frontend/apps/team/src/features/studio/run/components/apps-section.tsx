import pluralize from 'pluralize'
import { LayoutGrid, Plus, X } from 'lucide-react'
import type { ProjectSession } from '@blacksmith/api'
import { ActionMenu, Button, IconButton, Tooltip } from '@blacksmith/ui-kit'
import { DetailRow } from '../../screen/components/details/detail-row'
import { DetailRows } from '../../screen/components/details/detail-rows'
import { DetailSection } from '../../screen/components/details/detail-section'
import { useChatApps } from '../hooks/use-chat-apps'
import { appLogoOr } from '../../apps/utils/app-icon'

/** The Studio apps the agent works on in this chat, beside the repository, a row each; owners and admins add one from
 *  the workspace's own and take one off. Shown only once the chat works on an app. */
export function AppsSection({ session }: { session: ProjectSession }) {
  const chat = useChatApps(session)
  const count = chat.apps.length
  if (!chat.isShown) return null
  return (
    <DetailSection
      id="apps"
      label="Apps"
      summary={pluralize('app', count, true)}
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
              icon: appLogoOr(app.logo_url, <LayoutGrid size={15} aria-hidden />),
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
            icon={appLogoOr(app.logo_url, <LayoutGrid size={15} />)}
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
      </DetailRows>
    </DetailSection>
  )
}

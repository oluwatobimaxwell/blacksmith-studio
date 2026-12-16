import { Bell, CheckCheck } from 'lucide-react'
import { Button, EmptyState, Flex, Skeleton, Tab, TabList, Tabs } from '@blacksmith/ui-kit'
import { NotificationDayGroup } from './components/notification-day-group'
import { useNotificationsView, type NotificationsFilter } from './hooks/use-notifications-view'

const FILTERS: readonly NotificationsFilter[] = ['all', 'unread']

/** Every notification, a project's or everyone's, under the day each came: all of them or only the unread, with a way
 *  to mark them all read, and more as asked for. */
export function NotificationsList({ projectId }: { projectId?: string }) {
  const view = useNotificationsView(projectId)

  return (
    <Flex direction="column" gap="md">
      <Flex align="center" justify="space-between" gap="sm">
        <Tabs
          size="sm"
          index={FILTERS.indexOf(view.filter)}
          onChange={(index) => view.setFilter(FILTERS[index] ?? 'all')}
        >
          <TabList aria-label="Notifications to show">
            <Tab>All</Tab>
            <Tab>{view.unread > 0 ? `Unread ${view.unread}` : 'Unread'}</Tab>
          </TabList>
        </Tabs>
        {view.unread > 0 && (
          <Button size="xs" variant="subtle" leftIcon={<CheckCheck size={12} aria-hidden />} onClick={view.markAllRead}>
            Mark all read
          </Button>
        )}
      </Flex>

      {view.isLoading && Array.from({ length: 4 }, (_, index) => <Skeleton key={index} h="64px" borderRadius="md" />)}

      {view.isEmpty && (
        <EmptyState
          icon={<Bell size={24} strokeWidth={1.5} />}
          title={view.filter === 'unread' ? 'Nothing unread' : "You're all caught up"}
          description={
            view.filter === 'unread'
              ? 'Every notification here has been read.'
              : "We'll drop a note here whenever something needs you."
          }
        />
      )}

      {view.days.map((day) => (
        <NotificationDayGroup key={day.label} day={day} onSetRead={view.setRead} />
      ))}

      {view.hasMore && (
        <Button size="sm" variant="subtle" alignSelf="center" onClick={view.loadMore} isLoading={view.isLoadingMore}>
          Show older
        </Button>
      )}
    </Flex>
  )
}

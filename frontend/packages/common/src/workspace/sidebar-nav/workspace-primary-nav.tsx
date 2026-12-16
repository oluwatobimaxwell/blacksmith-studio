import type { ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { Box } from '@chakra-ui/react'
import { Flex, NavItem, NotificationBadge, Tooltip, useNavRailContext } from '@blacksmith/ui-kit'
import { SidebarSection, type SectionInfo } from '../sidebar-section'
import type { WorkspaceNavBadge, WorkspaceNavItem, WorkspaceNavSection } from './types'

interface WorkspacePrimaryNavProps {
  /** Ordered list of nav sections. Rendered top → bottom in the
   *  expanded rail; collapsed rail flattens them with a gap between
   *  each pair. */
  sections: WorkspaceNavSection[]
}

/**
 * Config-driven primary nav for a project workspace's inner sidebar.
 *
 * Each app builds a `WorkspaceNavSection[]` using its own paths, then
 * hands it in — the primitive handles the two rendering modes
 * (expanded sections vs. collapsed icon rail), active-state
 * detection, badges, and the auto-generated info-dialog explaining
 * what each section is for.
 */
export function WorkspacePrimaryNav({ sections }: WorkspacePrimaryNavProps) {
  const { pathname } = useLocation()
  const { isCollapsed } = useNavRailContext()

  const renderItem = (item: WorkspaceNavItem) => {
    const isActive = matchActive(pathname, item)
    const Icon = item.icon
    const node = (
      <NavItem
        as={NavLink}
        to={item.to}
        isActive={isActive}
        icon={<Icon size={16} strokeWidth={1.8} />}
        label={isCollapsed ? null : item.label}
        {...(isCollapsed
          ? {
              w: '40px',
              h: '40px',
              px: 0,
              py: 0,
              gap: 0,
              mx: 'auto',
              justifyContent: 'center',
              alignItems: 'center',
            }
          : {})}
        badge={!isCollapsed && item.badge ? renderExpandedBadge(item.badge) : undefined}
      />
    )
    if (!isCollapsed) return <div key={item.key}>{node}</div>
    return (
      <Tooltip key={item.key} label={item.label} placement="right" openDelay={120}>
        <Flex position="relative" mx="auto" w="40px" h="40px">
          {node}
          {item.badge && (
            <NotificationBadge
              label={item.badge.label}
              tone={item.badge.tone}
              size="md"
              withHalo
              position="absolute"
              top="6px"
              right="6px"
            />
          )}
        </Flex>
      </Tooltip>
    )
  }

  const top = sections.filter((s) => !s.pinToBottom)
  const bottom = sections.filter((s) => s.pinToBottom)

  if (isCollapsed) {
    return (
      <>
        {top.map((section, i) => (
          <Box key={section.title ?? section.items[0]?.key} mt={i > 0 ? 'md' : 0}>
            {section.items.map(renderItem)}
          </Box>
        ))}
        {bottom.length > 0 && <Box flex={1} minH="8px" />}
        {bottom.map((section, i) => (
          <Box key={section.title ?? section.items[0]?.key} mt={i > 0 || top.length > 0 ? 'md' : 0}>
            {section.items.map(renderItem)}
          </Box>
        ))}
      </>
    )
  }

  return (
    <>
      {top.map((section, i) => (
        <SidebarSection
          key={section.title ?? section.items[0]?.key}
          title={section.title}
          flushTop={section.flushTop ?? i === 0}
          info={resolveInfo(section)}
          {...section.data}
        >
          {section.items.map(renderItem)}
        </SidebarSection>
      ))}
      {bottom.length > 0 && <Box flex={1} minH="8px" />}
      {bottom.map((section, i) => (
        <SidebarSection
          key={section.title ?? section.items[0]?.key}
          title={section.title}
          flushTop={section.flushTop ?? i === 0}
          info={resolveInfo(section)}
        >
          {section.items.map(renderItem)}
        </SidebarSection>
      ))}
    </>
  )
}

function matchActive(pathname: string, item: WorkspaceNavItem): boolean {
  if (item.activeMatch === 'exact') return pathname === item.to
  return pathname === item.to || pathname.startsWith(`${item.to}/`)
}

function renderExpandedBadge(badge: WorkspaceNavBadge): ReactNode {
  return <NotificationBadge label={badge.label} tone={badge.tone} count={badge.count} text={badge.text} size="sm" />
}

function resolveInfo(section: WorkspaceNavSection): SectionInfo | undefined {
  if (!section.info) return undefined
  if ('features' in section.info) return section.info
  return {
    title: section.info.title,
    description: section.info.description,
    features: section.items
      .filter((item) => item.summary)
      .map((item) => ({
        label: item.label,
        description: item.summary ?? '',
        icon: <item.icon size={14} strokeWidth={1.8} />,
      })),
  }
}

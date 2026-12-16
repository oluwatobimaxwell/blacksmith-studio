import { Box } from '@chakra-ui/react'
import { InnerSidebarHintMark, InnerSidebarItem, InnerSidebarSection } from '@/shared/components/studio-frame'
import type { EnvironmentSidebarModel } from '../hooks/use-environment-sidebar'
import { EnvironmentSwitcher } from './environment-switcher'

/** The environment open, in a switcher that says how it stands, and its pages beneath it by group, each with what is
 *  going on there: the Infrastructures sidebar's own list, on the rail page and in a studio tab. */
export function EnvironmentSidebarBody({ sidebar }: { sidebar: EnvironmentSidebarModel }) {
  return (
    <>
      <Box px="sm" pb="sm">
        <EnvironmentSwitcher
          current={sidebar.current}
          face={sidebar.face}
          items={sidebar.items}
          onSelect={sidebar.onSwitch}
          onAdd={sidebar.onAdd}
        />
      </Box>
      {sidebar.sections.groups.map((group) => (
        <InnerSidebarSection key={group.title} title={group.title}>
          {group.links.map((link) => (
            <InnerSidebarItem
              key={link.label}
              to={link.to}
              label={link.label}
              meta={link.meta}
              icon={link.icon}
              isActive={link.isActive}
              end={link.hint && <InnerSidebarHintMark hint={link.hint} />}
            />
          ))}
        </InnerSidebarSection>
      ))}
    </>
  )
}

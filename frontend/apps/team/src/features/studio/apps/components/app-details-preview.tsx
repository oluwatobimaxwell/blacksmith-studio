import type { ReactNode } from 'react'
import { VStack } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import { LauncherMenuRow } from '../../screen/components/pane/launcher/launcher-menu-row'

interface Props {
  /** Its logo or glyph, as the launcher draws it. */
  icon: ReactNode
  label: string
  hint: string
  section: string
}

/** The app's line in Studio's menu as the form has it now, drawn as the launcher draws it, with the hint it shows on
 *  hover under it: a change is seen before it is saved. */
export function AppDetailsPreview({ icon, label, hint, section }: Props) {
  return (
    <VStack align="stretch" spacing="xs" p="xs" borderRadius="lg" bg="surface.subtle">
      <LauncherMenuRow
        as="div"
        icon={icon}
        label={label || 'Untitled'}
        end={
          <Text as="span" fontSize="13px" color="ink.muted">
            {section}
          </Text>
        }
      />
      <Text fontSize="13px" color="ink.muted" px="sm" pb="xs" noOfLines={1}>
        {hint || 'A few words under the label'}
      </Text>
    </VStack>
  )
}

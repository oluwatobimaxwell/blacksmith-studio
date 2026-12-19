import { HStack } from '@chakra-ui/react'
import { Lock } from 'lucide-react'
import type { ReviewedPermission } from '@blacksmith/api'
import { Badge, RowItem, Switch, Text } from '@blacksmith/ui-kit'

interface Props {
  permission: ReviewedPermission
  isGranted: boolean
  onToggle: (scope: string) => void
}

/** One permission the app asks for, with its reason: required ones are always given and say so, optional ones are a
 *  switch. */
export function InstallerPermission({ permission, isGranted, onToggle }: Props) {
  return (
    <RowItem
      py="sm"
      titleSize="sm"
      subtitleSize="13px"
      isSubtitleWrapped
      title={
        <HStack as="span" spacing="sm">
          <span>{permission.label}</span>
          {permission.is_new && <Badge intent="primary">New</Badge>}
        </HStack>
      }
      subtitle={permission.reason}
      end={
        permission.is_optional ? (
          <Switch aria-label={permission.label} isChecked={isGranted} onChange={() => onToggle(permission.scope)} />
        ) : (
          <HStack spacing="xs" color="ink.muted">
            <Lock size={13} aria-hidden />
            <Text fontSize="13px" color="ink.muted">
              Required
            </Text>
          </HStack>
        )
      }
    />
  )
}

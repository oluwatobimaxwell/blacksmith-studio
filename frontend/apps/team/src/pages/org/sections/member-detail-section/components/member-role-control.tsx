import { Flex } from '@chakra-ui/react'
import type { Enrollment, RoleF07Enum } from '@blacksmith/api'
import { Badge, Select, Text } from '@blacksmith/ui-kit'
import { useMemberRole } from '../hooks/use-member-role'

/** Their role on a row of its own: a choice for someone who may change it, else what it is. */
export function MemberRoleControl({ orgId, member }: { orgId: string; member: Enrollment }) {
  const role = useMemberRole(orgId, member)

  return (
    <Flex align="center" justify="space-between" gap="md">
      <Text fontSize="13px" color="ink.muted">
        Role
      </Text>
      {role.choices ? (
        <Select
          aria-label="Role"
          size="sm"
          w="148px"
          value={role.role}
          isDisabled={role.isChanging}
          onChange={(event) => role.pick(event.target.value as RoleF07Enum)}
        >
          {role.choices.map((choice) => (
            <option key={choice.value} value={choice.value}>
              {choice.label}
            </option>
          ))}
        </Select>
      ) : (
        <Badge intent={role.intent}>{role.label}</Badge>
      )}
    </Flex>
  )
}

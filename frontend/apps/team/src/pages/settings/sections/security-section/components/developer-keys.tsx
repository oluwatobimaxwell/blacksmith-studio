import { Flex, Skeleton, Text } from '@blacksmith/ui-kit'
import { useDeveloperKeys } from '@/api/hooks/apps'
import { DeveloperKeyRow } from './developer-key-row'

/** Where the apps CLI is signed in as this person, each one revocable. */
export function DeveloperKeys() {
  const { keys, revoke } = useDeveloperKeys()
  const listed = keys.data?.results ?? []

  return (
    <Flex direction="column" gap="md" maxW="640px">
      <Flex direction="column" gap="xs">
        <Text variant="eyebrow">Apps CLI</Text>
        <Text variant="muted" fontSize="sm">
          Computers where the apps CLI is signed in as you. Revoke one to sign it out.
        </Text>
      </Flex>
      {keys.isLoading ? (
        <Skeleton height="64px" borderRadius="md" />
      ) : listed.length === 0 ? (
        <Text variant="muted" fontSize="sm">
          The apps CLI isn't signed in anywhere.
        </Text>
      ) : (
        listed.map((each) => (
          <DeveloperKeyRow
            key={each.id}
            developerKey={each}
            isRevoking={revoke.isPending && revoke.variables?.path.id === each.id}
            onRevoke={() => revoke.mutate({ path: { id: each.id } })}
          />
        ))
      )}
    </Flex>
  )
}

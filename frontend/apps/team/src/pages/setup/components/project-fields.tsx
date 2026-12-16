import { Flex } from '@blacksmith/ui-kit'
import { IdentitySelect } from '@blacksmith/common/setup-flow'
import { ProjectNameField } from '@blacksmith/common/setup-wizard'
import type { TeamSetup } from '../hooks'

/** What the project is called, from its repository until changed, and the part of the code its reviews look at most,
 *  full stack unless picked. */
export function ProjectFields({ setup }: { setup: TeamSetup }) {
  return (
    <Flex direction="column" gap="lg">
      <ProjectNameField name={setup.name} onChange={setup.changeName} source="repo" />
      <IdentitySelect
        label="Discipline (optional)"
        placeholder="Full stack"
        options={setup.focuses}
        value={setup.focus}
        onSelect={setup.chooseFocus}
        isSearchable
      />
    </Flex>
  )
}

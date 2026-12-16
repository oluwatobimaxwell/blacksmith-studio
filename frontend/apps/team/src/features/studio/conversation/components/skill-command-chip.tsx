import { Flex, Text } from '@blacksmith/ui-kit'
import type { SkillCommand } from '../../composer/utils/skill-commands'

/** A skill the developer ran, as its command: `/code-review`, with its icon, and what it is on hover. */
export function SkillCommandChip({ skill }: { skill: SkillCommand }) {
  const Icon = skill.icon
  return (
    <Flex
      as="span"
      display="inline-flex"
      align="center"
      gap="6px"
      px="sm"
      py="2px"
      borderRadius="md"
      bg="accent.soft"
      color="accent.text"
      verticalAlign="middle"
      title={`${skill.title}: ${skill.hint}`}
    >
      <Icon size={13} aria-hidden />
      <Text as="span" fontFamily="mono" fontSize="13px" fontWeight={600} color="inherit">
        {skill.command}
      </Text>
    </Flex>
  )
}

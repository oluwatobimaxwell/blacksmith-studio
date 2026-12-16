import type { SkillCommand } from '../../composer/utils/skill-commands'

/** A way to open an empty chat: what it says on its chip and on hover, and what it puts in the composer. */
export type StarterPrompt = Pick<SkillCommand, 'command' | 'icon' | 'title' | 'hint'>

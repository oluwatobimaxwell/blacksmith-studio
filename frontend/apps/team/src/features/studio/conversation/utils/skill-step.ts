/** A step that loaded a skill: "using the skill `create-pr`", or as older runs wrote it, "looking at
 *  `blacksmith:create-pr`". */
const USED = /^using the skill `(?:[\w-]+:)?([\w-]+)`$/i
const USED_BEFORE = /^looking at `blacksmith:([\w-]+)`$/i

/** What a skill hands the agent when it loads, which older runs kept as if the agent had said it. */
const SKILL_TEXT = /^Base directory for this skill:/

/** The skill a step loaded, by its name; none for any other step. */
export function skillUsedIn(line: string): string | null {
  return (USED.exec(line) ?? USED_BEFORE.exec(line))?.[1] ?? null
}

/** Whether something the agent seems to have said is a skill's own instructions, which the chat leaves out. */
export function isSkillText(text: string): boolean {
  return SKILL_TEXT.test(text.trimStart())
}

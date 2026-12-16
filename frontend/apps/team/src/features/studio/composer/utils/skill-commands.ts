import {
  Activity,
  Bug,
  ClipboardPen,
  Code2,
  FilePen,
  FilePlus2,
  FileSearch,
  FlaskConical,
  GitPullRequest,
  KeyRound,
  ListChecks,
  MessageCircleQuestion,
  MessageSquareCode,
  MessagesSquare,
  MonitorSmartphone,
  Network,
  Palette,
  Radar,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Wrench,
  type LucideIcon,
} from 'lucide-react'

/** Where a skill sits in the work: starting it, checking it, or its pull request. */
export type SkillGroup = 'Start' | 'Check' | 'Pull request' | 'Ticket'

/** One of the teammate's skills, run by its slash command. */
export interface SkillCommand {
  /** Typed after a slash: `/code-review`. The skill's own name in the sandbox. */
  command: string
  icon: LucideIcon
  title: string
  /** What it does, in a few words, under the title. */
  hint: string
  /** Offered to open the chat, on a ticket nothing has been said on yet. */
  isStarter: boolean
  group: SkillGroup
}

const SECURITY_REVIEW: SkillCommand = {
  command: '/security-review',
  icon: ShieldCheck,
  title: 'Security review',
  hint: 'Look for security problems in the change',
  isStarter: false,
  group: 'Check',
}

/** Writes a new artifact from what the developer asks and the code, saved to the project. */
export const WRITE_ARTIFACT: SkillCommand = {
  command: '/write-artifact',
  icon: FilePlus2,
  title: 'Write an artifact',
  hint: 'A plan, spec or notes, saved to Artifacts',
  isStarter: false,
  group: 'Start',
}

/** The pull request's skills, offered in every chat that writes to a branch. */
const PULL_REQUEST_SKILLS: readonly SkillCommand[] = [
  {
    command: '/address-review',
    icon: MessagesSquare,
    title: 'Act on the review',
    hint: "Change what the pull request's reviewers asked for",
    isStarter: false,
    group: 'Pull request',
  },
  {
    command: '/update-pr',
    icon: FilePen,
    title: 'Update the description',
    hint: 'Rewrite it to match the change as it stands',
    isStarter: false,
    group: 'Pull request',
  },
  {
    command: '/create-pr',
    icon: GitPullRequest,
    title: 'Create a pull request',
    hint: 'From the changes on the branch',
    isStarter: false,
    group: 'Pull request',
  },
  {
    command: '/fix-checks',
    icon: Wrench,
    title: 'Fix the failing checks',
    hint: 'Read what failed in CI, fix it and push',
    isStarter: false,
    group: 'Pull request',
  },
]

/** The skills the teammate has in the studio, by the slash command that runs each. */
export const SKILL_COMMANDS: readonly SkillCommand[] = [
  {
    command: '/plan',
    icon: ListChecks,
    title: 'Plan the work',
    hint: 'Read first, then propose an approach',
    isStarter: true,
    group: 'Start',
  },
  {
    command: '/build',
    icon: Code2,
    title: 'Build the ticket',
    hint: 'Write the change, with tests',
    isStarter: true,
    group: 'Start',
  },
  {
    command: '/explain',
    icon: FileSearch,
    title: 'Explain the code',
    hint: 'Walk through what this touches',
    isStarter: true,
    group: 'Start',
  },
  {
    command: '/questions',
    icon: MessageCircleQuestion,
    title: 'Find what is unclear',
    hint: 'Questions before any code',
    isStarter: true,
    group: 'Start',
  },
  {
    command: '/run-tests',
    icon: FlaskConical,
    title: 'Run the tests',
    hint: 'And fix what fails',
    isStarter: false,
    group: 'Check',
  },
  {
    command: '/code-review',
    icon: ScanSearch,
    title: 'Code review',
    hint: 'The reviewer approves it or asks for changes',
    isStarter: false,
    group: 'Check',
  },
  {
    command: '/bug-review',
    icon: Bug,
    title: 'Hunt for bugs',
    hint: "Claude Code's own review of the change",
    isStarter: false,
    group: 'Check',
  },
  SECURITY_REVIEW,
  {
    command: '/simplify',
    icon: Sparkles,
    title: 'Simplify the change',
    hint: 'Tidy it for reuse and clarity',
    isStarter: false,
    group: 'Check',
  },
  {
    command: '/test-cases',
    icon: ClipboardPen,
    title: 'Write test cases',
    hint: 'Saved to the QA checklist',
    isStarter: false,
    group: 'Check',
  },
  {
    command: '/fix-preview',
    icon: MonitorSmartphone,
    title: 'Fix the preview',
    hint: 'Deploy the work and get it showing in Previews',
    isStarter: false,
    group: 'Check',
  },
  {
    command: '/design-notes',
    icon: Palette,
    title: 'Fix the design notes',
    hint: 'Change what the design review noted, then mark each one',
    isStarter: false,
    group: 'Check',
  },
  {
    command: '/code-notes',
    icon: MessageSquareCode,
    title: 'Fix the review comments',
    hint: 'Change what the code review noted, then mark each one',
    isStarter: false,
    group: 'Check',
  },
  ...PULL_REQUEST_SKILLS,
]

/** The studio's skill run by `command`, to offer the same one in another chat. */
function studioSkill(command: string): SkillCommand {
  const skill = SKILL_COMMANDS.find((each) => each.command === command)
  if (!skill) throw new Error(`No studio skill ${command}`)
  return skill
}

/** The teammate's skills in the codebase studio: the studio's, but those about a ticket. */
export const CODE_COMMANDS: readonly SkillCommand[] = [
  studioSkill('/plan'),
  studioSkill('/explain'),
  studioSkill('/questions'),
  WRITE_ARTIFACT,
  studioSkill('/run-tests'),
  studioSkill('/code-review'),
  studioSkill('/bug-review'),
  SECURITY_REVIEW,
  studioSkill('/simplify'),
  studioSkill('/fix-preview'),
  ...PULL_REQUEST_SKILLS,
]

/** The DevOps teammate's skills in Deployments, with the pull request's. */
export const DEVOPS_COMMANDS: readonly SkillCommand[] = [
  {
    command: '/diagnose-deploy',
    icon: Stethoscope,
    title: 'Why did the deploy fail?',
    hint: 'Read its log and find the cause',
    isStarter: true,
    group: 'Start',
  },
  {
    command: '/check-services',
    icon: Activity,
    title: 'Check the services',
    hint: 'Are they up, and what their logs say',
    isStarter: true,
    group: 'Start',
  },
  {
    command: '/check-variables',
    icon: KeyRound,
    title: 'Check the variables',
    hint: 'What is missing or never read',
    isStarter: true,
    group: 'Start',
  },
  {
    command: '/explain-setup',
    icon: Network,
    title: 'Explain the setup',
    hint: 'Services, images, ports and environments',
    isStarter: true,
    group: 'Start',
  },
  SECURITY_REVIEW,
  ...PULL_REQUEST_SKILLS,
]

/** The security teammate's skills in the Security center: going through the findings and fixing them, checked and
 *  opened as a pull request. */
export const SECURITY_COMMANDS: readonly SkillCommand[] = [
  {
    command: '/triage-threats',
    icon: Radar,
    title: 'Go through the threats',
    hint: 'Which are real, what to fix, what to mute',
    isStarter: true,
    group: 'Start',
  },
  {
    command: '/fix-threats',
    icon: Wrench,
    title: 'Fix the threats',
    hint: 'Verified, fixed, tested, as a pull request',
    isStarter: true,
    group: 'Start',
  },
  studioSkill('/run-tests'),
  SECURITY_REVIEW,
  ...PULL_REQUEST_SKILLS,
]

/** Every skill any chat offers, to show a message that runs one as that skill wherever it was sent. */
export const ALL_SKILL_COMMANDS: readonly SkillCommand[] = [
  ...new Set([...SKILL_COMMANDS, ...DEVOPS_COMMANDS, ...CODE_COMMANDS, ...SECURITY_COMMANDS]),
]

/** Every skill a chat beside a page can run, whichever page it is: each page's own, none of them about a ticket. */
const PANEL_COMMANDS: readonly SkillCommand[] = [
  ...new Set([...CODE_COMMANDS, ...DEVOPS_COMMANDS, ...SECURITY_COMMANDS]),
]

/** A chat's skills: all of them, and its starters to open it. */
function chatSkills(commands: readonly SkillCommand[], starters: readonly SkillCommand[] = commands): ChatSkills {
  return { commands, starters: starters.filter((skill) => skill.isStarter) }
}

/** A chat beside a page: the page's own skills first, and its starters, then every other skill a chat about no ticket
 *  can run, so the teammate does what is asked whichever page it was opened from. */
function panelSkills(own: readonly SkillCommand[]): ChatSkills {
  return chatSkills([...new Set([...own, ...PANEL_COMMANDS])], own)
}

/** The groups, in the order the work goes through them. */
export const SKILL_GROUPS: readonly SkillGroup[] = ['Start', 'Check', 'Pull request', 'Ticket']

/** The skills one chat offers: all of them in its composer and quick actions, and its starters to open it. */
export interface ChatSkills {
  commands: readonly SkillCommand[]
  starters: readonly SkillCommand[]
}

export const STUDIO_SKILLS = chatSkills(SKILL_COMMANDS)

export const CODE_SKILLS = panelSkills(CODE_COMMANDS)

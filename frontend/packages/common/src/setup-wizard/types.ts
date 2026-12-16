import type { Archetype, Specialization } from '../utils'
import type { StackAnswer } from '../stack-picker'

/** The three ways to start, chosen on the first screen, and the one a
 *  program participant is sent down: its blueprints, nothing else. */
export type SetupPath = 'product' | 'existing' | 'blank' | 'program'

/** The paths the first screen offers. */
export type SourcePath = Exclude<SetupPath, 'program'>

/** The cohort or work trial someone is setting up in. */
export interface SetupProgram {
  id: string
  kind: 'cohort' | 'work_trial'
  name: string
  blueprints: readonly string[]
  sharedProjects: boolean
  /** A work trial's length; its deadline runs from setup finishing. */
  lengthDays: number | null
  /** A work trial's code is made on the applicant's own GitHub, and is
   *  theirs to keep. */
  onApplicantGithub: boolean
}

export type StepId = 'source' | 'build' | 'repo' | 'goal' | 'setup'

export interface BlueprintChoice extends StackAnswer {
  slug: string
  title: string
  /** They left the drawer's suggested stack as it was. */
  isStackDefault: boolean
}

export interface ScaffoldChoice extends StackAnswer {
  /** "Write nothing" and "not asked yet" are both two blank strings;
   *  this tells them apart. */
  isAnswered: boolean
}

/** Everything a person has answered. Saved as the draft. */
export interface SetupAnswers {
  path: SetupPath | null
  step: StepId
  /** The furthest step reached on this path, by index. Finished steps
   *  up to here can be reopened from the header. */
  reached: number
  name: string
  isNameEdited: boolean
  repoId: string | null
  repoFullName: string | null
  blueprint: BlueprintChoice | null
  scaffold: ScaffoldChoice
  archetype: Archetype | null
  specialization: Specialization | null
}

export interface SetupState extends SetupAnswers {
  projectId: string | null
  isCreating: boolean
  errorMessage: string | null
  direction: 'forward' | 'back'
}

export type SetupAction =
  | { type: 'CHOOSE_PATH'; path: SetupPath }
  | { type: 'TAKE_BLUEPRINT'; blueprint: BlueprintChoice }
  | { type: 'SELECT_REPO'; repoId: string; repoFullName: string; repoName: string }
  /** The repository a project already made was given. */
  | { type: 'REPO_ATTACHED' }
  | { type: 'CHANGE_NAME'; name: string }
  | { type: 'CHOOSE_SCAFFOLD'; stack: StackAnswer; isAnswer: boolean }
  | { type: 'SELECT_GOAL'; archetype?: Archetype; specialization?: Specialization }
  | { type: 'NEXT' }
  | { type: 'BACK' }
  | { type: 'GO_TO_STEP'; step: StepId }
  | { type: 'CREATE' }
  | { type: 'CREATE_OK'; projectId: string }
  | { type: 'CREATE_FAILED'; message: string }
  | { type: 'RESET' }

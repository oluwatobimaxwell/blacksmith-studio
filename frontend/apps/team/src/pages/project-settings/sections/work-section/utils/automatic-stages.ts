import { AutomaticStagesEnum, type FlowSettings } from '@blacksmith/api'

/** The stages a project can let run with no one there, as switches beside its limits. Each arrives here with the
 *  agent that does a person's part in it. */
export const AUTOMATIC_STAGE_SWITCHES = [
  {
    stage: AutomaticStagesEnum.PLAN,
    label: 'Plan automatically',
    helper:
      'When Plan has room, the next ticket in Backlog with a person assigned moves to Plan. The planner writes its intent, and a reviewer agent approves it or hands the ticket back to that person. Tickets nobody is assigned stay in Backlog. Each step spends AI credit.',
  },
  {
    stage: AutomaticStagesEnum.SPECS,
    label: 'Write specs automatically',
    helper:
      "The planner writes the ticket's spec, and a reviewer agent checks it against the code and approves it, or hands the ticket back to its assignee. Each step spends AI credit.",
  },
  {
    stage: AutomaticStagesEnum.TEST,
    label: 'Test automatically',
    helper:
      "A tester agent runs the ticket's test cases on its preview, writing them from the spec when there are none. It sends failures back to Build, and the ticket moves to Deploy once every case, the code review and CI pass. Each step spends AI credit.",
  },
  {
    stage: AutomaticStagesEnum.DEPLOY,
    label: 'Merge automatically',
    helper:
      'A releaser agent merges the pull request once its review, CI and test cases pass on the latest commit, and the ticket moves to Done. The merge goes live wherever the repository deploys on merge, with no one looking first. It sends a branch that needs work back to Build, or hands the ticket back to its assignee.',
  },
] as const

const ORDER = Object.values(AutomaticStagesEnum)

/** The stages that run by themselves, as saved: none while the settings are not known. */
export const automaticStagesOf = (settings: FlowSettings | undefined): AutomaticStagesEnum[] =>
  settings?.automatic_stages ?? []

/** `stages` with `stage` switched on or off, in the board's order. */
export const withStage = (stages: AutomaticStagesEnum[], stage: AutomaticStagesEnum, isOn: boolean) =>
  ORDER.filter((one) => (one === stage ? isOn : stages.includes(one)))

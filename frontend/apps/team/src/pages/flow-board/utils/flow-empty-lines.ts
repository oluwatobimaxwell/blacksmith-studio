import type { TaskStatusEnum } from '@blacksmith/api'

/** What an empty column says. */
export const FLOW_EMPTY_LINES: Partial<Record<TaskStatusEnum, string>> = {
  backlog: 'Nothing waiting to be planned.',
  plan: 'Nothing being planned.',
  specs: 'No spec being written.',
  build: 'Nothing being built.',
  review: 'Nothing being reviewed.',
  test: 'Nothing being tested.',
  deploy: 'Nothing waiting to ship.',
  done: 'Nothing shipped in the last two weeks.',
  maintain: 'Nothing raised from production.',
}

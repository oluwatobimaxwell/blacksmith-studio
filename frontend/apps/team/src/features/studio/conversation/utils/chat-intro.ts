import type { Task } from '@blacksmith/api'

/** What an empty chat opens with: what it is about, the question it asks, and where the work goes. */
export interface ChatIntro {
  /** A ticket's code, shown before its title. */
  code?: string
  title: string
  question: string
  /** Where every change goes, as the line under the starters says it. */
  branchNote: string
}

export function ticketIntro(task: Pick<Task, 'code' | 'title'>, teammateName: string): ChatIntro {
  return {
    code: task.code,
    title: task.title,
    question: `What should ${teammateName} work on?`,
    branchNote: "Every change goes to this ticket's branch.",
  }
}

/** A ticket dropped on a chat, before it is sent: the new Code chat it starts, with whoever will work it. */
export function ticketDropIntro(teammateName: string | null): ChatIntro {
  return {
    title: 'New Code chat',
    question: teammateName ? `Anything ${teammateName} should know first?` : 'Anything to know before it starts?',
    branchNote: `${teammateName ?? 'The agent'} works it on a branch of its own, ending in a pull request.`,
  }
}

export function codeIntro(projectName: string, teammateName: string): ChatIntro {
  return {
    title: `${projectName} · Code`,
    question: `What should ${teammateName} change?`,
    branchNote: "Every change goes to this chat's own branch, opened as a pull request.",
  }
}

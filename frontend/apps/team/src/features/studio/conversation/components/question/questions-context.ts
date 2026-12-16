import { createContext, useContext } from 'react'
import type { StudioQuestions } from '../../hooks/use-studio-questions'

/** The teammate's questions in the chat, for the cards that show them. */
export const QuestionsContext = createContext<StudioQuestions | null>(null)

export function useQuestions(): StudioQuestions {
  const questions = useContext(QuestionsContext)
  if (!questions) throw new Error('useQuestions needs the studio chat above it')
  return questions
}

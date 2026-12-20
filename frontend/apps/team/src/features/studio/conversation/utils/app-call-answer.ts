import { parseStepRecord, stepText } from '@blacksmith/common'

/** What a call that made an app or opened its tab answered: whether it did, the app's name, and why not. */
export interface AppCallAnswer {
  isOk: boolean
  name: string
  message: string
}

/** The answer as a code session gets it: a call that did answers with its data as JSON, one refused with only the
 *  words why. Null before there is an answer. */
export function appCallAnswer(text: string): AppCallAnswer | null {
  const said = text.trim()
  if (!said) return null
  const data = parseStepRecord(said)
  if (!data) return { isOk: false, name: '', message: said }
  return { isOk: true, name: stepText(data.name), message: stepText(data.message) }
}

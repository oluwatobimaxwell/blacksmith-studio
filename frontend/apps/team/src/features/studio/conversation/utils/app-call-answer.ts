import { parseStepRecord, stepText } from '@blacksmith/common'

/** What a call that made an app or opened its tab answered: whether it did, the app's name, and why not. */
export interface AppCallAnswer {
  isOk: boolean
  /** The Studio id of the app a call made; '' for any other answer. */
  appId: string
  name: string
  message: string
}

/** The answer as a code session gets it: a call that did answers with its data as JSON, one refused with only the
 *  words why. Null before there is an answer. */
export function appCallAnswer(text: string): AppCallAnswer | null {
  const said = text.trim()
  if (!said) return null
  const data = parseStepRecord(said)
  if (!data) return { isOk: false, appId: '', name: '', message: said }
  return { isOk: true, appId: stepText(data.app_id), name: stepText(data.name), message: stepText(data.message) }
}

const ERROR = /\b(error|exception|traceback|fatal|critical)\b|\berr!/i

/** Whether a log line reads as something going wrong. */
export function isErrorLine(text: string): boolean {
  return ERROR.test(text)
}

export interface CodeSandboxCopy {
  title: string
  description: string
  cta: string
}

export const CODE_SANDBOX_PENDING: Omit<CodeSandboxCopy, 'cta'> = {
  title: 'Rebuilding Code Sandbox',
  description: "Your Code Sandbox is rebuilding. Sprint planning is paused until it's ready.",
}

const BROKEN: Record<'missing' | 'failed', CodeSandboxCopy> = {
  missing: {
    title: 'Rebuild the Code Sandbox',
    description: 'Nobody can read your code without it: no reviews, no answers about the codebase, no sprint planning.',
    cta: 'Rebuild',
  },
  failed: {
    title: 'The Code Sandbox failed',
    description: 'The last build failed, so nothing can open your code. Rebuild it to unblock the team.',
    cta: 'Retry',
  },
}

// For a snapshot state the API adds later: honest rather than throwing.
const FALLBACK: CodeSandboxCopy = {
  title: 'Code Sandbox needs attention',
  description: "The Code Sandbox isn't in a usable state. Rebuild it to unblock sprint planning.",
  cta: 'Rebuild',
}

/** What to say about a Code Sandbox that is not ready and not rebuilding. A failed build's recorded reason is a
 *  sentence of its own, so it stands in for the generic line. */
export function codeSandboxCopy(state: string, failureReason?: string | null): CodeSandboxCopy {
  const copy = BROKEN[state as 'missing' | 'failed'] ?? FALLBACK
  return state === 'failed' && failureReason ? { ...copy, description: failureReason } : copy
}

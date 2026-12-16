import { vi } from 'vitest'
import type { RunControls } from '../run/hooks/use-run-controls'

/** Run controls with no session and nothing on offer, for a spec to override. */
export function controls(over: Partial<RunControls> = {}): RunControls {
  return {
    isLive: false,
    sessionConnectors: null,
    isReplying: false,
    isInterrupting: false,
    isEnding: false,
    isTryingAgain: false,
    confirmEnd: {
      isOpen: false,
      onOpen: vi.fn(),
      onClose: vi.fn(),
      onToggle: vi.fn(),
    } as unknown as RunControls['confirmEnd'],
    interrupt: vi.fn(),
    tryAgain: vi.fn(),
    endSession: vi.fn(),
    ...over,
  }
}

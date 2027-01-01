import { CloudOff, Moon, ServerCrash, ServerOff, type LucideIcon } from 'lucide-react'
import type { SandboxMachine } from '@blacksmith/api'

/** A note over the composer about where the chat's work runs, when that is not as it should be. */
export interface MachineNotice {
  icon: LucideIcon
  title: string
  text: string
}

/** What the chat should know before it sends: that Studio's connection is down, or that its sandbox is paused,
 *  failed to start, or was lost; nothing while all is well. Studio's connection comes first, as nothing else is
 *  current without it. */
export function machineNotice(
  isOffline: boolean,
  machine: SandboxMachine | null,
  teammateName: string,
): MachineNotice | null {
  if (isOffline)
    return {
      icon: CloudOff,
      title: "Can't reach Studio",
      text: "Your connection dropped, so this chat isn't updating. It reconnects on its own, and what you send waits until it does.",
    }
  switch (machine?.state) {
    case 'suspended':
    case 'archiving':
    case 'archived':
      return {
        icon: Moon,
        title: `${teammateName}'s computer is paused`,
        text: 'It was put away with its work to free room. Your next message wakes it, which takes a few seconds.',
      }
    case 'failed':
      return {
        icon: ServerCrash,
        title: `${teammateName}'s computer couldn't start`,
        text: `${machine.message || 'Something went wrong while it was starting.'} Your next message tries again.`,
      }
    case 'lost':
      return {
        icon: ServerOff,
        title: `${teammateName}'s computer stopped`,
        text: 'It went away before its work was done. Anything already pushed is safe, and your next message starts a new one.',
      }
    default:
      return null
  }
}

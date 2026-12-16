import { useEffect, useState } from 'react'
import { useDisclosure } from '@blacksmith/ui-kit'

/** A link's address being typed in its own popover, starting from the one in force: kept with `https://` added when
 *  it has no scheme of its own, or taken off, each closing the popover. */
export function useLinkDraft(current: string | undefined, setLink: (href: string | undefined) => void) {
  const popover = useDisclosure()
  const [typed, setTyped] = useState(current ?? '')
  useEffect(() => setTyped(current ?? ''), [current])
  const done = (href: string | undefined) => {
    setLink(href)
    popover.onClose()
  }
  return {
    popover,
    typed,
    type: setTyped,
    keep: () => {
      const address = typed.trim()
      done(address ? (/^[a-z]+:/i.test(address) ? address : `https://${address}`) : undefined)
    },
    remove: () => done(undefined),
  }
}

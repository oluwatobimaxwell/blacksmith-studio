import { createElement } from 'react'
import { Avatar } from '@blacksmith/ui-kit'
import type { DocumentPresence, DocumentWriter } from '../types'

/** The assistant as they show on the page while they write in it, or nothing while they are not. */
export function writingPresence(section: string | null, writer: DocumentWriter): DocumentPresence | undefined {
  if (!section) return undefined
  return {
    sectionId: section,
    label: `${writer.name} is writing…`,
    avatar: createElement(Avatar, { size: '2xs', name: writer.name, src: writer.avatarUrl }),
  }
}

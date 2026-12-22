import type { ReactNode } from 'react'
import { Badge, Divider, Flex } from '@blacksmith/ui-kit'
import type { ProjectDocument } from '@blacksmith/api'
import { useDocDetailItems } from '../../hooks/use-doc-detail-items'
import { DetailsHero } from './details-hero'
import { DetailsRows } from './details-rows'
import { DetailsSection } from './details-section'
import { DocMark } from '../list/doc-mark'
import { DocReaders } from '../detail/doc-readers'

/** Beside a doc, as a file's details sit beside it in a drive: what it is and what it is about, its facts, and who has
 *  read it; in place of its heading what its app edits there, and under it what can be done to it. */
interface Props {
  doc: ProjectDocument
  /** In place of its heading, such as its title and summary being changed. */
  heading?: ReactNode
  /** Under its heading: what can be done to it. */
  actions?: ReactNode
}

export function DocDetailsPanel({ doc, heading, actions }: Props) {
  const items = useDocDetailItems(doc)
  return (
    <Flex direction="column" gap="lg" px="lg" py="lg">
      {heading || (
        <DetailsHero
          icon={<DocMark doc={doc} size="md" />}
          title={doc.title}
          tags={
            <>
              <Badge intent="neutral">{doc.kind_display}</Badge>
              {doc.is_upcoming && <Badge intent="warning">Upcoming</Badge>}
            </>
          }
          summary={doc.summary || undefined}
        />
      )}
      {actions}
      <Divider borderColor="border.subtle" />
      <DetailsSection title="About">
        <DetailsRows items={items} />
      </DetailsSection>
      <DetailsSection title="Read by" count={doc.read_by?.length ?? 0}>
        <DocReaders doc={doc} />
      </DetailsSection>
    </Flex>
  )
}

import { DocSidebarItem } from '@/features/docs/components'
import { InnerSidebarItem, InnerSidebarSection } from '@/shared/components/studio-frame'
import { artifactIcon } from '../utils/artifact-icon'
import type { ChatArtifact } from '../utils/handed-artifacts'

interface Props {
  title: string
  artifacts: readonly ChatArtifact[]
  openKey: string
  onOpen: (key: string) => void
  /** Where one no longer among the project's goes: the Artifacts page. */
  docsHref: string
}

/** Some of this chat's artifacts, under a title, each opened in place and shown as the project's list shows it; one no
 *  longer there leads to the Artifacts page. Nothing when there are none. */
export function ChatArtifactsSection({ title, artifacts, openKey, onOpen, docsHref }: Props) {
  if (!artifacts.length) return null
  return (
    <InnerSidebarSection title={title} count={artifacts.length}>
      {artifacts.map(({ doc, key, artifact }) => {
        if (key && artifact) {
          return (
            <DocSidebarItem
              key={key}
              doc={artifact}
              to={() => onOpen(key)}
              href={doc.to ?? docsHref}
              isActive={key === openKey}
            />
          )
        }
        const Icon = artifactIcon(doc)
        return (
          <InnerSidebarItem
            key={key ?? doc.title}
            to={key ? () => onOpen(key) : (doc.to ?? docsHref)}
            label={doc.title}
            meta={key ? undefined : 'Not found any more'}
            icon={<Icon size={13} aria-hidden />}
            isActive={key !== null && key === openKey}
          />
        )
      })}
    </InnerSidebarSection>
  )
}

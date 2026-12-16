import { useMemo } from 'react'
import { subjectTarget, type StudioSubject } from '../../screen/utils/studio-subject'
import { handedArtifacts } from '../utils/handed-artifacts'
import { handedOnly } from '../utils/written-artifacts'
import { useArtifactHref } from './use-artifact-href'
import { useChatArtifacts } from './use-chat-artifacts'
import { useWrittenArtifacts } from './use-written-artifacts'

/** A chat's artifacts: those its teammate wrote or changed, and those handed to it apart from these. */
export function useChatArtifactList(subject: StudioSubject) {
  const written = useWrittenArtifacts(subject, useArtifactHref())
  const docs = useChatArtifacts(subjectTarget(subject))
  const handed = useMemo(() => handedOnly(handedArtifacts(docs), written), [docs, written])
  return { written, handed }
}

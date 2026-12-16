import { useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import { useStableCallback } from '@/shared/hooks'
import { artifactKeyOf } from '../../artifacts/utils/artifact-key'
import { OpenArtifactContext } from '../components/open-artifact-context'

/** Opens an artifact named in the chat: in a codebase chat's studio, whole in its Artifacts tab; elsewhere, or for an
 *  address that is no artifact's, on its own page. */
export function useOpenArtifact() {
  const inStudio = useContext(OpenArtifactContext)
  const navigate = useNavigate()
  return useStableCallback((doc: { path?: string; to?: string }) => {
    const key = artifactKeyOf(doc)
    if (inStudio && key) inStudio(key)
    else if (doc.to) navigate(doc.to)
  })
}

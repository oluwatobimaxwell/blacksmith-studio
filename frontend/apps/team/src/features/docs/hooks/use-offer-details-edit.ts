import { useCallback, useContext, useEffect, useRef } from 'react'
import { ArtifactDetailsContext, type DetailsEdit } from '../context/artifact-details'

/** Offers the artifact's title and summary, as its editor holds them, to edit in the Details panel; taken back once
 *  the editor closes. Offered again only as they change, however often the editor redraws. */
export function useOfferDetailsEdit({ title, summary }: DetailsEdit['draft'], change: DetailsEdit['change']) {
  const offerEdit = useContext(ArtifactDetailsContext)?.offerEdit
  const latest = useRef(change)
  latest.current = change
  const changeLatest = useCallback<DetailsEdit['change']>((part) => latest.current(part), [])
  useEffect(() => {
    offerEdit?.({ draft: { title, summary }, change: changeLatest })
  }, [offerEdit, title, summary, changeLatest])
  useEffect(() => () => offerEdit?.(null), [offerEdit])
}

import { useState } from 'react'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useCurrentProject } from '@/shared/hooks'
import { designAddress } from '../utils/design-address'
import { screenWidthPx } from '@/shared/utils/screen-widths'
import { type StudioBranch } from '../../utils/studio-branch'
import { useDesignPlace } from './use-design-place'
import { useDesignSite } from './use-design-site'
import { useStudioPage } from '../../screen/hooks/use-studio-page'

/** The Design page: the site this work is looked at on, the address open in it and the one being typed, the width it
 *  is shown at, and whether the site refuses to be shown in a frame. A page cannot read where another site's frame
 *  has moved to, so the address follows the page only when its snip script says where it has gone; without it, the
 *  bar keeps what was last opened. */
export function useDesignView(work: StudioBranch) {
  const { project } = useCurrentProject()
  const p = useBuildPath()
  const { open } = useStudioPage(work.target)
  const place = useDesignPlace(work.target)
  const { site, isTicket, isLoading, isFailed } = useDesignSite(work)
  const base = site?.url ?? ''
  const address = place.at || base
  const [typed, setTyped] = useState<string | null>(null)
  const [loads, setLoads] = useState(0)

  return {
    isLoading,
    isTicket,
    /** The branch's newest deploy failed, and nothing of it is live. */
    isFailed,
    hasEnvironment: !!site,
    isRefused: site?.isRefused === true,
    canManage: project?.can_manage === true,
    settingsHref: p.build(Path.ProjectSettingsWork),
    /** Opens Go live, where the ticket's branch is deployed to a feature environment of its own. */
    openPreview: () => open('preview'),
    address,
    typed: typed ?? address,
    setTyped,
    open: () => {
      place.open(designAddress(typed ?? address, base))
      setTyped(null)
    },
    /** Where the page went by itself; a typed address the reviewer has not opened yet stays. */
    follow: (next: string) => place.open(next),
    reload: () => setLoads((count) => count + 1),
    frameKey: String(loads),
    width: place.width,
    setWidth: place.setWidth,
    widthPx: screenWidthPx(place.width),
  }
}

export type DesignViewState = ReturnType<typeof useDesignView>

import { Fragment } from 'react'
import { Layers } from 'lucide-react'
import { Button } from '../../atoms/button'
import { Banner } from './banner'
import type { StackedBanner } from './use-banner-stack'

interface BannerStackSummaryProps {
  /** Most pressing first. */
  banners: StackedBanner[]
  onOpen: () => void
}

/** Several notices folded into one strip: how many, what each is about in a line, and the way to read them all. */
export function BannerStackSummary({ banners, onOpen }: BannerStackSummaryProps) {
  return (
    <Banner
      surface="strip"
      variant={banners[0]?.props.variant ?? 'neutral'}
      icon={<Layers size={16} aria-hidden />}
      title={`${banners.length} notices for you`}
      description={banners.map((banner, i) => (
        <Fragment key={banner.id}>
          {i > 0 && ' · '}
          {banner.props.title}
        </Fragment>
      ))}
      action={
        <Button variant="ghost" size="sm" onClick={onOpen}>
          See all {banners.length}
        </Button>
      }
    />
  )
}

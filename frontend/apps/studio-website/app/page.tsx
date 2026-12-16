import { LatestPostsSection } from '@/components/blog/latest-posts-section'
import { ClosingSection, FaqSection, FeaturesList, Hero, SelfHostSection, WaysSection } from '@/components/home'
import { postSummaries } from '@/lib/post-summaries'

export default function HomePage() {
  return (
    <>
      <Hero />
      <FeaturesList />
      <WaysSection />
      <SelfHostSection />
      <LatestPostsSection posts={postSummaries()} />
      <FaqSection />
      <ClosingSection />
    </>
  )
}

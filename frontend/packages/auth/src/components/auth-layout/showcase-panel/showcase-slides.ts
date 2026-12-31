import discussDetailDark from '../../../assets/showcase/discuss-detail.dark.webp'
import discussDetailLight from '../../../assets/showcase/discuss-detail.light.webp'
import discussDark from '../../../assets/showcase/discuss.dark.webp'
import discussLight from '../../../assets/showcase/discuss.light.webp'
import planDetailDark from '../../../assets/showcase/plan-detail.dark.webp'
import planDetailLight from '../../../assets/showcase/plan-detail.light.webp'
import planDark from '../../../assets/showcase/plan.dark.webp'
import planLight from '../../../assets/showcase/plan.light.webp'
import reviewDetailDark from '../../../assets/showcase/review-detail.dark.webp'
import reviewDetailLight from '../../../assets/showcase/review-detail.light.webp'
import reviewDark from '../../../assets/showcase/review.dark.webp'
import reviewLight from '../../../assets/showcase/review.light.webp'
import type { ShowcaseSlide } from './showcase-slide'

/**
 * The scenes, the team first. Each window and detail comes from a website
 * screenshot master (`frontend/apps/studio-website/captures/shots` in the
 * parent repo, taken from the probe). A detail is a moment the window
 * itself does not show, so the two never repeat each other:
 *
 *   cwebp -q 86 -m 6 -sharp_yuv 04-sprint-board.<mode>.png -o plan.<mode>.webp
 *   cwebp -lossless -z 9 -crop 998 514 884 772 10-ticket-people.<mode>.png -o plan-detail.<mode>.webp
 *   discuss: window 54-artifact-comments, detail the same master, crop 2244 280 636 644
 *   review:  window 16-test-cases, detail 17-test-case-failed, crop 1770 4 1110 1056
 *
 * The details are lossless, as UI text and hairlines are what lossy
 * encoding smears, and each records its crop's width. Retake the
 * masters with the website's `npm run shots`, then run these again.
 */
export const SHOWCASE_SLIDES: ShowcaseSlide[] = [
  {
    id: 'plan',
    title: 'One board for your team and the agent',
    body: 'Every ticket has its person. The agent picks up its share and works beside them.',
    alt: "A sprint board in Studio: tickets in To do, In progress, In review and QA, each with a teammate's initials and the agent's mark, and their pull requests marked Changes or Approved. In front, the people on one ticket: Daniel working on it now, Ines and Amara earlier.",
    window: { light: planLight, dark: planDark },
    detail: { light: planDetailLight, dark: planDetailDark, pixelWidth: 884 },
  },
  {
    id: 'discuss',
    title: 'Work it out together',
    body: 'Your team comments where the work is, and the agent answers with the change made.',
    alt: 'A shared doc in Studio with comments beside it: Amara asks how long a payment wait is, and the agent answers with a suggested edit to accept or reject. Sofia and Daniel talk through refunds below.',
    window: { light: discussLight, dark: discussDark },
    detail: { light: discussDetailLight, dark: discussDetailDark, pixelWidth: 636 },
  },
  {
    id: 'review',
    title: 'Check it before it ships',
    body: 'The agent writes the test cases for each change. Your team marks them, and it fixes what fails.',
    alt: 'Test cases for a change in Studio: three marked passed by Ines, one failed with a note on why, and three still to test, with a progress bar above them.',
    window: { light: reviewLight, dark: reviewDark },
    detail: { light: reviewDetailLight, dark: reviewDetailDark, pixelWidth: 1110 },
  },
]

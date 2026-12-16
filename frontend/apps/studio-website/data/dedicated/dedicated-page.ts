import type { FeaturePart } from '@/data/features/pages'

/** The dedicated-setup page's part after the form, laid out as a feature page's part. */
export const DEDICATED_PAGE_PARTS: FeaturePart[] = [
  {
    id: 'what-you-get',
    title: 'What a dedicated setup is.',
    body: 'It is the self-hosted studio, run for you: the same product, on a server that belongs to your team alone.',
    points: [
      { title: 'Just your team', body: 'A studio of your own, on a server no other customer shares.' },
      { title: 'Your server or ours', body: 'On a server you own, in your cloud or your office, or on one of ours.' },
      { title: 'Set up for you', body: 'We install it and set it up with you, so your team can start working.' },
      { title: 'One monthly fee', body: 'You pay us monthly. Tell us about your team and we will send the details.' },
    ],
  },
]

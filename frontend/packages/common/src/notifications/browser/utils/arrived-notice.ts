/** A notification that just arrived, as the person's channel carries it. */
export interface ArrivedNotice {
  action: 'arrived'
  id: string
  kind: string
  title: string
  body: string
  action_url: string
}

/** Only an arrival is shown: the channel also says when notifications are read. */
export const ARRIVED = { action: 'arrived' } as const

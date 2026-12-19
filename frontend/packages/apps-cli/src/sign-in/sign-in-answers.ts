import type { Workspace } from '../studio/credentials.js'

export interface SignInBegun {
  device_code: string
  user_code: string
  verification_url: string
  expires_in: number
  interval: number
}

export interface SignInCollected {
  state: 'pending' | 'approved' | 'denied' | 'expired' | 'collected'
  key: string
  workspace: Workspace | null
}

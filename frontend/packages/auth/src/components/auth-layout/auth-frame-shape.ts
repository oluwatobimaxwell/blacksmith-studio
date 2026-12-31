import { createContext, useContext } from 'react'

/** Which frame an auth page sits in: one column in the middle, or a form beside a picture. */
export type AuthFrameShape = 'centred' | 'split'

export const AuthFrameShapeContext = createContext<AuthFrameShape>('split')

/** The frame's shape, so a page lines its heading up with it: in the middle, or on the form's left edge. */
export function useAuthFrameShape(): AuthFrameShape {
  return useContext(AuthFrameShapeContext)
}

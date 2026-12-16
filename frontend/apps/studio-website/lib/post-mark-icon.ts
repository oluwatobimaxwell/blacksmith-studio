import type { ComponentType } from 'react'
import { Box, KeyRound, Server, Users } from 'lucide-react'
import { LogoMarkIcon } from '@/components/blog/logo-mark-icon'
import { PostMark } from '@/data/blog/post'

/** The icon each cover mark draws. */
export const POST_MARK_ICON: Record<PostMark, ComponentType<{ size: number; strokeWidth: number }>> = {
  [PostMark.Key]: KeyRound,
  [PostMark.People]: Users,
  [PostMark.Server]: Server,
  [PostMark.Logo]: LogoMarkIcon,
  [PostMark.Box]: Box,
}

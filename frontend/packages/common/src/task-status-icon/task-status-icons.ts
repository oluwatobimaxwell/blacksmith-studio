import {
  Ban,
  Circle,
  CircleCheck,
  CircleDashed,
  CircleDotDashed,
  CircleSlash,
  Eye,
  FlaskConical,
  MessagesSquare,
  Palette,
  type LucideIcon,
} from 'lucide-react'
import type { TaskStatusEnum } from '@blacksmith/api'

/** One shape per status, so the board lanes and the list rows can be
 *  told apart by shape, not only by a colour a reader may not see. */
export const TASK_STATUS_ICONS: Record<TaskStatusEnum, LucideIcon> = {
  draft: CircleDotDashed,
  todo: Circle,
  in_progress: CircleDashed,
  in_review: Eye,
  walkthrough: MessagesSquare,
  qa: FlaskConical,
  design_review: Palette,
  blocked: Ban,
  done: CircleCheck,
  cancelled: CircleSlash,
}

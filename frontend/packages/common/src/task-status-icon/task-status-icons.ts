import {
  Ban,
  Code,
  Circle,
  CircleCheck,
  CircleDashed,
  CircleDotDashed,
  CircleSlash,
  Eye,
  FlaskConical,
  Inbox,
  Lightbulb,
  Rocket,
  TestTube,
  MessagesSquare,
  Palette,
  PencilRuler,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import type { TaskStatusEnum } from '@blacksmith/api'

/** One shape per status, so the board lanes and the list rows can be
 *  told apart by shape, not only by a colour a reader may not see. */
export const TASK_STATUS_ICONS: Record<TaskStatusEnum, LucideIcon> = {
  draft: CircleDotDashed,
  backlog: Inbox,
  plan: Lightbulb,
  design: PencilRuler,
  build: Code,
  test: TestTube,
  deploy: Rocket,
  todo: Circle,
  in_progress: CircleDashed,
  in_review: Eye,
  walkthrough: MessagesSquare,
  qa: FlaskConical,
  design_review: Palette,
  blocked: Ban,
  done: CircleCheck,
  maintain: Wrench,
  cancelled: CircleSlash,
}

import type { AppTool } from '@blacksmith/apps-sdk/server'
import { greet } from './greet'

export const tools: AppTool[] = [greet]

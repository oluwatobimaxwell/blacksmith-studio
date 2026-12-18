import { SignInMethodEnum } from '@blacksmith/api'
import type { ValuesStepKey } from './values-step-copy'

export interface FieldGroup {
  title?: string
  description?: string
  /** The values in the group, by name, in order. */
  names: string[]
  /** A shortcut shown above the group's fields. */
  shortcut?: 'firebase-config'
  /** The step's choice the group belongs to: shown, and its values asked for, only when that one is picked. */
  preset?: string
}

/** How each step's values are set out in cards. A step not listed shows its values in one card. */
export const FIELD_GROUPS: Partial<Record<ValuesStepKey, FieldGroup[]>> = {
  address: [{ names: ['TEAM_APP_URL', 'SITE_URL'] }],
  storage: [
    { title: 'Bucket', names: ['AWS_S3_ENDPOINT_URL', 'AWS_S3_REGION_NAME', 'AWS_STORAGE_BUCKET_NAME'] },
    {
      title: 'Access key',
      description: 'A key that can read and write the bucket.',
      names: ['AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY'],
    },
  ],
  sign_in: [
    {
      title: 'Web app',
      description: 'From Project settings, under Your apps.',
      names: ['FIREBASE_API_KEY', 'FIREBASE_AUTH_DOMAIN', 'FIREBASE_PROJECT_ID', 'FIREBASE_APP_ID'],
      shortcut: 'firebase-config',
      preset: SignInMethodEnum.FIREBASE,
    },
    {
      title: 'Service account',
      description: 'From Project settings, under Service accounts.',
      names: ['FIREBASE_SERVICE_ACCOUNT'],
      preset: SignInMethodEnum.FIREBASE,
    },
  ],
  ai: [
    { title: 'Required', names: ['DEEPSEEK_API_KEY'] },
    { title: 'Optional', names: ['ANTHROPIC_API_KEY', 'OPENAI_API_KEY', 'XAI_API_KEY'] },
  ],
  email: [
    { title: 'Mail server', names: ['EMAIL_HOST', 'EMAIL_PORT'] },
    { title: 'Sign-in', description: 'The SMTP user and password.', names: ['EMAIL_HOST_USER', 'EMAIL_HOST_PASSWORD'] },
    { title: 'Sender', names: ['DEFAULT_FROM_EMAIL'] },
  ],
}

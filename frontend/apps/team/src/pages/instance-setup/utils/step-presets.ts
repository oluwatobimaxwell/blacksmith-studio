import { Cloud, Flame, KeyRound, Mail, Server, type LucideIcon } from 'lucide-react'
import { SignInMethodEnum } from '@blacksmith/api'
import { hostIs } from './host-is'
import type { ValuesStepKey } from './values-step-copy'

export interface StepPreset {
  key: string
  label: string
  description: string
  icon: LucideIcon
  /** The values the service always takes. */
  values: Record<string, string>
  /** Whether saved values look like this service's. */
  matches: (values: Record<string, string>) => boolean
  /** Where to make what the step asks for. */
  consoleUrl?: string
  /** Regions to pick from, each with the values it takes. */
  regions?: { label: string; values: Record<string, string> }[]
}

/** Amazon SES's regions with an SMTP endpoint the wizard offers. */
const SES_REGIONS = ['us-east-1', 'us-east-2', 'us-west-2', 'eu-west-1', 'eu-central-1', 'eu-north-1', 'ap-southeast-1']

const endpoint = (values: Record<string, string>) => values.AWS_S3_ENDPOINT_URL ?? ''

const signInMethod = (values: Record<string, string>) => values.SIGN_IN_METHOD ?? ''

/** Services a step knows, picked from a list, with the values they always take filled in. */
export const STEP_PRESETS: Partial<Record<ValuesStepKey, StepPreset[]>> = {
  sign_in: [
    {
      key: SignInMethodEnum.PASSWORD,
      label: 'Accounts on this Studio',
      description: 'People sign in with an email and a password kept on this Studio. Nothing else to set up.',
      icon: KeyRound,
      values: { SIGN_IN_METHOD: SignInMethodEnum.PASSWORD },
      matches: (values) => signInMethod(values) === SignInMethodEnum.PASSWORD,
    },
    {
      key: SignInMethodEnum.FIREBASE,
      label: 'Firebase',
      description: 'People sign in with a Firebase project of your own, which adds Google and GitHub sign-in.',
      icon: Flame,
      values: { SIGN_IN_METHOD: SignInMethodEnum.FIREBASE },
      matches: (values) => signInMethod(values) === SignInMethodEnum.FIREBASE,
      consoleUrl: 'https://console.firebase.google.com/',
    },
  ],
  storage: [
    {
      key: 's3',
      label: 'Amazon S3',
      description: "Amazon's object storage.",
      icon: Cloud,
      values: { AWS_S3_ENDPOINT_URL: '', AWS_S3_REGION_NAME: 'eu-north-1' },
      matches: (values) => !endpoint(values) && !!values.AWS_STORAGE_BUCKET_NAME,
      consoleUrl: 'https://s3.console.aws.amazon.com/s3/home',
    },
    {
      key: 'r2',
      label: 'Cloudflare R2',
      description: 'No fees for downloading files. Put your account ID in the endpoint.',
      icon: Cloud,
      values: { AWS_S3_ENDPOINT_URL: 'https://<account-id>.r2.cloudflarestorage.com', AWS_S3_REGION_NAME: 'auto' },
      matches: (values) => hostIs(endpoint(values), 'r2.cloudflarestorage.com'),
      consoleUrl: 'https://dash.cloudflare.com/?to=/:account/r2',
    },
    {
      key: 'contabo',
      label: 'Contabo',
      description: 'Object storage from the hosting company.',
      icon: Cloud,
      values: { AWS_S3_ENDPOINT_URL: 'https://eu2.contabostorage.com', AWS_S3_REGION_NAME: 'default' },
      matches: (values) => hostIs(endpoint(values), 'contabostorage.com'),
      consoleUrl: 'https://new.contabo.com/storage/object-storage',
    },
    {
      key: 'other',
      label: 'Another S3 storage',
      description: 'Supabase, MinIO, Backblaze and others. Fill in its endpoint and region.',
      icon: Server,
      values: { AWS_S3_ENDPOINT_URL: '', AWS_S3_REGION_NAME: '' },
      matches: (values) => !!endpoint(values),
    },
  ],
  email: [
    {
      key: 'ses',
      label: 'Amazon SES',
      description: "Amazon's mail service. Pick the region your account is in.",
      icon: Mail,
      values: { EMAIL_PORT: '587' },
      matches: (values) => hostIs(values.EMAIL_HOST ?? '', 'amazonaws.com'),
      consoleUrl: 'https://console.aws.amazon.com/ses/home',
      regions: SES_REGIONS.map((region) => ({
        label: region,
        values: { EMAIL_HOST: `email-smtp.${region}.amazonaws.com`, EMAIL_PORT: '587' },
      })),
    },
    {
      key: 'other',
      label: 'Another mail server',
      description: 'Any SMTP server, such as Postmark, Resend or your own.',
      icon: Server,
      values: {},
      matches: (values) => !!values.EMAIL_HOST,
    },
  ],
}

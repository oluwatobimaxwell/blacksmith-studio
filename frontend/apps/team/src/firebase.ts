import { getApp, getApps, initializeApp } from 'firebase/app'
import { getAuth, type Auth } from 'firebase/auth'
import type { FirebaseWebConfig } from '@blacksmith/api'
import { firebaseOptions } from '@/shared/utils/firebase-options'

/** Firebase, started once, from the project the instance serves. */
export function startFirebase(served?: FirebaseWebConfig): Auth {
  if (getApps().length) return getAuth(getApp())
  const options = firebaseOptions(served)
  if (import.meta.env.DEV && options.projectId?.startsWith('demo-')) {
    // eslint-disable-next-line no-console
    console.warn(
      '[firebase] Using DEMO config from .env. Sign-in/up will fail until ' +
        'you replace VITE_FIREBASE_* with values from the Firebase console.',
    )
  }
  return getAuth(initializeApp(options))
}

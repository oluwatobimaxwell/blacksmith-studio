import type { FirebaseOptions } from 'firebase/app'
import type { FirebaseWebConfig } from '@blacksmith/api'

/** The Firebase project to sign in with: the one the instance serves, or, on a deployment that serves none, the
 *  one the app was built with. */
export function firebaseOptions(served?: FirebaseWebConfig): FirebaseOptions {
  if (served?.project_id) {
    return {
      apiKey: served.api_key,
      authDomain: served.auth_domain,
      projectId: served.project_id,
      appId: served.app_id,
    }
  }
  return {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  }
}

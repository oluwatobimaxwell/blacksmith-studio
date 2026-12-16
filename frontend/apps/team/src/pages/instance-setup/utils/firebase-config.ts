/** The firebaseConfig fields the wizard saves, by the name the console gives them. */
const FIELDS = {
  apiKey: 'FIREBASE_API_KEY',
  authDomain: 'FIREBASE_AUTH_DOMAIN',
  projectId: 'FIREBASE_PROJECT_ID',
  appId: 'FIREBASE_APP_ID',
}

/** The values in a firebaseConfig pasted from the Firebase console, as code or JSON. Empty when none is found. */
export function parseFirebaseConfig(text: string): Record<string, string> {
  return Object.fromEntries(
    Object.entries(FIELDS).flatMap(([field, name]) => {
      const found = text.match(new RegExp(`["']?${field}["']?\\s*:\\s*["']([^"']+)["']`))
      return found ? [[name, found[1]!]] : []
    }),
  )
}

import { createFirebaseAuthAdapter, createPasswordAuthAdapter, type AuthAdapter } from '@blacksmith/auth'
import { SignInMethodEnum, type Instance } from '@blacksmith/api'
import { startFirebase } from '@/firebase'

/** Sign-in the way the instance offers it: with its own accounts, or with the Firebase project it serves. */
export function signInAdapter(instance: Instance | undefined): AuthAdapter {
  if (instance?.sign_in_method === SignInMethodEnum.PASSWORD) return createPasswordAuthAdapter()
  return createFirebaseAuthAdapter(startFirebase(instance?.firebase))
}

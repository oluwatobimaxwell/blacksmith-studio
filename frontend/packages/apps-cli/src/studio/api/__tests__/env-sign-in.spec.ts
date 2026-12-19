import { envSignIn } from '../env-sign-in.js'

const FULL = {
  BLACKSMITH_STUDIO_URL: 'http://backend:8000',
  BLACKSMITH_APPS_KEY: 'bsk_1',
  BLACKSMITH_APPS_WORKSPACE_ID: 'w1',
  BLACKSMITH_APPS_WORKSPACE_NAME: 'Acme',
}

describe('envSignIn', () => {
  it('should sign in from the environment when all of it is given', () => {
    expect(envSignIn(FULL)).toEqual({
      server: 'http://backend:8000',
      key: 'bsk_1',
      workspace: { id: 'w1', name: 'Acme' },
    })
  })

  it('should leave the saved sign-in to answer when any of it is missing', () => {
    expect(envSignIn({ ...FULL, BLACKSMITH_APPS_KEY: '' })).toBeNull()
  })
})

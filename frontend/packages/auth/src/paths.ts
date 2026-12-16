export enum AuthPath {
  Login = '/login',
  Register = '/register',
  ForgotPassword = '/forgot-password',
  ResetPassword = '/reset-password',
  ChangePassword = '/change-password',
}

export function buildAuthPath(path: AuthPath, params?: Record<string, string>): string {
  let result: string = path
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      result = result.replace(`:${key}`, encodeURIComponent(value))
    }
  }
  return result
}

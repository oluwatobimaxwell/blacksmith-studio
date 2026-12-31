import { type BaseSyntheticEvent, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useAuthContext } from '../../../components/auth-provider'
import { useAuth } from '../../../hooks/use-auth'
import { useRedirectAfterAuth } from '../../../redirect'
import type { SignedUpHandler } from '../../../types'
import { socialSignInSuccess } from '../../utils/social-sign-in-success'

const schema = z.object({
  email: z.string().min(1, 'Email is required').email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
})

type FormValues = z.infer<typeof schema>

/** Signing in with email comes in two steps: the address, then its password. */
export type LoginStep = 'email' | 'password'

export function useLoginPage(onSignedUp?: SignedUpHandler) {
  const navigate = useNavigate()
  const { login } = useAuth()
  const { adapter, isSignUpInviteOnly } = useAuthContext()
  const [step, setStep] = useState<LoginStep>('email')
  const { postAuthRedirect, buildAuthTo } = useRedirectAfterAuth()

  const {
    register,
    handleSubmit,
    trigger,
    control,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  })

  const email = useWatch({ control, name: 'email' })

  const goNext = () => navigate(postAuthRedirect ?? '/', { replace: true })

  const signIn = handleSubmit(({ email, password }) => {
    login.mutate({ email, password }, { onSuccess: goNext })
  })

  // The address first, checked on its own: the password is asked for only once there is one to sign in as.
  const onSubmit = (event?: BaseSyntheticEvent) => {
    if (step === 'password') return signIn(event)
    event?.preventDefault()
    return trigger('email').then((isValid) => isValid && setStep('password'))
  }

  const changeEmail = () => {
    login.reset()
    setStep('email')
  }

  const onSocialSuccess = socialSignInSuccess(onSignedUp, goNext)

  return {
    register,
    errors,
    onSubmit,
    step,
    email,
    changeEmail,
    hasQuickWays: adapter.socialProviders.length > 0,
    isSignUpInviteOnly,
    login,
    buildAuthTo,
    goNext,
    onSocialSuccess,
  }
}

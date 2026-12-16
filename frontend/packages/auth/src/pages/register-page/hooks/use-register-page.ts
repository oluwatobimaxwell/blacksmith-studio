import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useAuth } from '../../../hooks/use-auth'
import { useRedirectAfterAuth } from '../../../redirect'
import type { SignedUpHandler } from '../../../types'
import { socialSignInSuccess } from '../../utils/social-sign-in-success'

const schema = z.object({
  displayName: z.string().optional(),
  email: z.string().min(1, 'Email is required').email('Enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

type FormValues = z.infer<typeof schema>

export function useRegisterPage(onSignedUp?: SignedUpHandler) {
  const navigate = useNavigate()
  const { register: signUp } = useAuth()
  const { postAuthRedirect, buildAuthTo } = useRedirectAfterAuth()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { displayName: '', email: '', password: '' },
  })

  const goNext = () => navigate(postAuthRedirect ?? '/', { replace: true })

  const onSubmit = handleSubmit(({ email, password, displayName }) => {
    signUp.mutate(
      { email, password, displayName: displayName || undefined },
      {
        onSuccess: (user) => {
          onSignedUp?.(user, 'email')
          goNext()
        },
      },
    )
  })

  const onSocialSuccess = socialSignInSuccess(onSignedUp, goNext)

  return {
    register,
    errors,
    onSubmit,
    signUp,
    buildAuthTo,
    goNext,
    onSocialSuccess,
  }
}

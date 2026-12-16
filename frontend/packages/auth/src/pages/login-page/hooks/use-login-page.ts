import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useAuth } from '../../../hooks/use-auth'
import { useRedirectAfterAuth } from '../../../redirect'
import type { SignedUpHandler } from '../../../types'
import { socialSignInSuccess } from '../../utils/social-sign-in-success'

const schema = z.object({
  email: z.string().min(1, 'Email is required').email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
})

type FormValues = z.infer<typeof schema>

export function useLoginPage(onSignedUp?: SignedUpHandler) {
  const navigate = useNavigate()
  const { login } = useAuth()
  const { postAuthRedirect, buildAuthTo } = useRedirectAfterAuth()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  })

  const goNext = () => navigate(postAuthRedirect ?? '/', { replace: true })

  const onSubmit = handleSubmit(({ email, password }) => {
    login.mutate({ email, password }, { onSuccess: goNext })
  })

  const onSocialSuccess = socialSignInSuccess(onSignedUp, goNext)

  return {
    register,
    errors,
    onSubmit,
    login,
    buildAuthTo,
    goNext,
    onSocialSuccess,
  }
}

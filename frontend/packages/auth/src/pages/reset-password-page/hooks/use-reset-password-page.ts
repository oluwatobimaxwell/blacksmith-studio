import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { useAuth } from '../../../hooks/use-auth'
import { AuthPath } from '../../../paths'

const schema = z
  .object({
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirm: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.password === data.confirm, {
    path: ['confirm'],
    message: 'Passwords do not match',
  })

type FormValues = z.infer<typeof schema>

export function useResetPasswordPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const oobCode = searchParams.get('oobCode') ?? ''
  const { confirmPasswordReset } = useAuth()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { password: '', confirm: '' },
  })

  const onSubmit = handleSubmit(({ password }) => {
    confirmPasswordReset.mutate(
      { oobCode, newPassword: password },
      { onSuccess: () => navigate(AuthPath.Login, { replace: true }) },
    )
  })

  const missingCode = !oobCode

  return {
    register,
    errors,
    onSubmit,
    confirmPasswordReset,
    missingCode,
  }
}

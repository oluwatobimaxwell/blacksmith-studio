import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useAuth } from '../../../hooks/use-auth'

const schema = z.object({
  email: z.string().min(1, 'Email is required').email('Enter a valid email'),
})

type FormValues = z.infer<typeof schema>

export function useForgotPasswordPage() {
  const { sendPasswordResetEmail } = useAuth()

  const {
    register,
    handleSubmit,
    formState: { errors },
    getValues,
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  })

  const onSubmit = handleSubmit(({ email }) => {
    sendPasswordResetEmail.mutate(email)
  })

  const sentTo = sendPasswordResetEmail.isSuccess ? getValues('email') : null

  const reset = () => sendPasswordResetEmail.reset()

  return {
    register,
    errors,
    onSubmit,
    sendPasswordResetEmail,
    sentTo,
    reset,
  }
}

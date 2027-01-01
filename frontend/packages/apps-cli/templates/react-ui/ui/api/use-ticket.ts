import { useStudio } from '@blacksmith/apps-react'

export function useTicket(id: string) {
  return useStudio().useGetTicket({ id })
}

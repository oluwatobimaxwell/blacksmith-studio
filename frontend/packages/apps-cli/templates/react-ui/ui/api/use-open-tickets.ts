import { useStudio } from '@blacksmith/apps-react'

export function useOpenTickets() {
  return useStudio().useGetTickets({ is_open: true })
}

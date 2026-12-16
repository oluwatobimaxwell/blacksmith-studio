/** The place picked once `id` is picked on the radar: it, or none when it was picked already. */
export const togglePlace = (current: string, id: string | null): string => (id && id !== current ? id : '')

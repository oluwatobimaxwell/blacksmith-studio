/** The service filter's choices: every service, then each one, with how many of the lines each printed.
 *  `lineServices` names the service of each line, in order. */
export function serviceFilterOptions(services: string[], lineServices: string[]) {
  const counts = new Map<string, number>()
  for (const service of lineServices) counts.set(service, (counts.get(service) ?? 0) + 1)
  return [
    { value: '', label: 'All services', count: lineServices.length },
    ...services.map((service) => ({ value: service, label: service, count: counts.get(service) ?? 0 })),
  ]
}

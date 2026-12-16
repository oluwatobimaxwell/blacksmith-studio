export function firstErrorMessage(...errors: unknown[]): string | undefined {
  return errors.find((error): error is Error => error instanceof Error)?.message
}

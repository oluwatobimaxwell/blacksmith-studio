/** The setup code every setup call carries, as the endpoints read it. */
export function setupCodeHeader(code: string) {
  return { headers: { 'X-Setup-Code': code } }
}

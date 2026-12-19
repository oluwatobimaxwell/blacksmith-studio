/** What the CLI tells the person: plain lines on stdout. */
export class Output {
  constructor(private readonly write: (line: string) => void = (line) => process.stdout.write(`${line}\n`)) {}

  line(text = ''): void {
    this.write(text)
  }
}

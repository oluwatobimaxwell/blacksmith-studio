/** Text as lowercase words joined by dashes, accents dropped, at most `longest` characters: "Café Planner!" is
 *  "cafe-planner". */
export function slugify(text: string, longest: number): string {
  return (text || '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, longest)
    .replace(/-+$/, '')
}

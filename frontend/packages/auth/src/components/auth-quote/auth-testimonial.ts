/** One customer's words about the product, as they agreed to have them shown: what they said, and who they are. */
export interface AuthTestimonial {
  quote: string
  name: string
  /** Their role and company: "Head of Engineering, Northwind". */
  role: string
}

export interface ReviewedPermission {
  scope: string
  label: string
  reason: string
  is_optional: boolean
  is_new: boolean
  is_granted: boolean
}

/** What adding a bundle would do, as Studio reviewed it. */
export interface Review {
  id: string
  name: string
  version: string
  connect: string[]
  permissions: ReviewedPermission[]
  installed: { version: string } | null
}

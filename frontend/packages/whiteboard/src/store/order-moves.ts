/** The order with these ids moved to the front, keeping their own order. */
export const toFront = (order: readonly string[], ids: readonly string[]) => [
  ...order.filter((id) => !ids.includes(id)),
  ...order.filter((id) => ids.includes(id)),
]

/** The order with these ids moved to the back, keeping their own order. */
export const toBack = (order: readonly string[], ids: readonly string[]) => [
  ...order.filter((id) => ids.includes(id)),
  ...order.filter((id) => !ids.includes(id)),
]

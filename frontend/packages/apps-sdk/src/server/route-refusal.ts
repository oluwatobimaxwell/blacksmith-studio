/** A route saying no: answered with its status, and its reason as `detail`, which the screen shows. */
export class RouteRefusal extends Error {
  constructor(
    readonly status: number,
    readonly detail: string,
  ) {
    super(detail)
    this.name = 'RouteRefusal'
  }
}

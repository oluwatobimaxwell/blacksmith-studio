/** The foot of an app's page: who made it, how Studio keeps it apart, and whether Studio has looked at it. */
export function appNotice(name: string, author: string, isReviewed: boolean): string {
  const maker = author ? `${name} is made by ${author}, not by Studio.` : `${name} is not made by Studio.`
  const review = isReviewed ? '' : ' Studio has not reviewed it.'
  return `${maker} Its screens run on their own address, kept apart from Studio and from other apps.${review}`
}

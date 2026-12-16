/** Why a new workspace starts without a free trial, and what happens
 *  instead: its kind has none, or its creator had theirs already. */
export function noTrialNote(kindOffersTrial: boolean): string {
  return kindOffersTrial
    ? "You've already had the free trial for this kind of workspace, so this one starts without it. Pick a plan once it's set up."
    : "This kind of workspace starts without a free trial. You'll choose a plan as soon as it's set up."
}

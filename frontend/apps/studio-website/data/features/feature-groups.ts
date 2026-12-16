/** The parts of the work the sidebar groups the features under, in the page's order. */
export enum FeatureGroup {
  Plan = 'Plan',
  Build = 'Build',
  Ship = 'Ship',
  Workspace = 'Workspace',
}

export const FEATURE_GROUP_ORDER: FeatureGroup[] = [
  FeatureGroup.Plan,
  FeatureGroup.Build,
  FeatureGroup.Ship,
  FeatureGroup.Workspace,
]

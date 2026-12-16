/**
 * Guided tours: a card pinned to something on the page, one step at a
 * time, across as many routes as the tour needs.
 *
 * Three pieces, each usable without the ones above it. `CoachMark` in
 * the kit draws one card and knows nothing about sequences.
 * `TourProvider` owns the sequence and takes its steps as data and
 * its storage as an interface. An app supplies the tours and a store.
 *
 * Mounting it:
 *
 * ```tsx
 * <TourProvider tours={TOURS} store={store}>
 *   <App />
 * </TourProvider>
 * ```
 *
 * Marking something a step can point at:
 *
 * ```tsx
 * <Button {...tourAnchor('start-sprint')}>Start the sprint</Button>
 * ```
 *
 * Starting one on arrival: `useTourTrigger('first-day')`.
 * Replaying one from a control: `useTour().start('first-day')`.
 */
export { tourAnchor } from './anchor'
export { createMemoryTourStore } from './memory-store'
export { useTour, type ActiveTour, type TourApi } from './tour-context'
export { TourProvider } from './tour-provider'
export type { TourDefinition, TourProgress, TourProgressStore, TourStep } from './types'

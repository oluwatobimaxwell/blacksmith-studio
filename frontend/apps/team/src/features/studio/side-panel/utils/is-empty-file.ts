import type { TaskPrFile } from '@blacksmith/api'

/** Created with nothing in it: there is no patch to draw, which is not the same as no diff. */
export const isEmptyFile = (file: TaskPrFile) => !file.patch && file.status === 'added'

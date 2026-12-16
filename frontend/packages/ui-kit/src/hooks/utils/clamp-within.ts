/** `value` kept between 0 and `most`; a `most` under 0, when the thing is larger than its room, is taken as 0. */
export const clampWithin = (value: number, most: number) => Math.min(Math.max(value, 0), Math.max(most, 0))

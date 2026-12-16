import type { TaskUsage } from '@blacksmith/api'

/** What a chat has used so far. */
export const SESSION_USAGE: TaskUsage = {
  total: {
    calls: 42,
    input_tokens: 96_000,
    cached_input_tokens: 610_000,
    cache_creation_input_tokens: 48_000,
    output_tokens: 21_000,
    total_tokens: 775_000,
    credits: 38,
  },
  runs: [],
}

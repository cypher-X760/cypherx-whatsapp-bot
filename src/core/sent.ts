import { TtlCache } from './cache.js'

/** IDs of messages this bot sent, so it never reacts to its own output. */
export const sentByBot = new TtlCache(10 * 60_000, 2_000)

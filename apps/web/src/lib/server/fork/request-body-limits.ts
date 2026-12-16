/**
 * Body size ceilings for fork routes that take more than upstream's 4 MB
 * default (seam T-23), spread into upstream's `REQUEST_BODY_LIMITS`. Literal
 * numbers, like that table, because the server entry loads it.
 *
 * Trust document upload accepts files up to 25 MB (`MAX_TRUST_FILE_BYTES`);
 * the ceiling sits above it, with room for the multipart framing, so a file
 * over the limit gets the route's own message rather than a bare 413.
 */
const MB = 1024 * 1024

export const FORK_REQUEST_BODY_LIMITS: ReadonlyArray<{ path: string; maxBytes: number }> = [
  { path: '/api/fork-trust/documents/', maxBytes: 26 * MB },
]

/** Seam T-23: upstream's body cap never undercuts what a fork route accepts. */
import { expect, it } from 'vitest'
import { DEFAULT_REQUEST_BODY_LIMIT, requestBodyLimit } from '@/lib/server/request-body-limit'
import { MAX_TRUST_FILE_BYTES } from '@/lib/server/fork/trust/documents.service'

it('lets a Trust document upload carry the largest file the route accepts', () => {
  const path = '/api/fork-trust/documents/8b9c2f1e-0000-4000-8000-000000000001/file'
  // Above the route's own cap, so an oversized file gets the route's message.
  expect(requestBodyLimit(path)).toBeGreaterThan(MAX_TRUST_FILE_BYTES + 64 * 1024)
})

it('leaves other fork routes on the default', () => {
  expect(requestBodyLimit('/api/fork-trust/controls/aws.s3')).toBe(DEFAULT_REQUEST_BODY_LIMIT)
})

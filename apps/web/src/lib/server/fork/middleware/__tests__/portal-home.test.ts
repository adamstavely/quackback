/** Seam T-16: the bare portal root goes to the hub, on the primary domain only. */
import { describe, expect, it } from 'vitest'
import { hubRedirect } from '../portal-home'

const get = (url: string, host: string) => new Request(url, { headers: { host } })
const never = async () => false
const always = async () => true

describe('hubRedirect', () => {
  it('sends the bare root on the primary domain to the hub', async () => {
    const res = await hubRedirect(get('https://portal.acme.test/', 'portal.acme.test'), {}, never)
    expect(res?.status).toBe(307)
    expect(res?.headers.get('location')).toBe('/hub')
  })

  it("leaves a section host's home alone (trust.acme.test shows Trust)", async () => {
    const req = get('https://trust.acme.test/', 'trust.acme.test')
    expect(await hubRedirect(req, { sectionHome: '/trust' }, never)).toBeNull()
  })

  it("leaves a feedback host's root alone, which upstream marks with no home", async () => {
    const req = get('https://feedback.acme.test/', 'feedback.acme.test')
    expect(await hubRedirect(req, {}, always)).toBeNull()
  })

  it('leaves any other path alone', async () => {
    const req = get('https://portal.acme.test/roadmap', 'portal.acme.test')
    expect(await hubRedirect(req, {}, never)).toBeNull()
  })
})

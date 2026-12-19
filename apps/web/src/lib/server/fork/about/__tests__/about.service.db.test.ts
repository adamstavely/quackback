/**
 * About page writes (plans/v2/80-about-page.md §5): the config round-trips
 * through `fork_settings`, the switch drives the header tab, and every write
 * leaves an audit row.
 */
import { describe, it, expect, vi, beforeEach, afterEach, afterAll } from 'vitest'
import { createId, type PrincipalId, type UserId } from '@quackback/ids'
import { createDbTestFixture, testDb } from '@/lib/server/__tests__/db-test-fixture'
import { auditLog, eq, principal, user } from '@/lib/server/db'
import { forkSettings } from '@/lib/server/fork/db'

vi.mock('@/lib/server/db', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/server/db')>()),
  db: (await import('@/lib/server/__tests__/db-test-fixture')).testDb,
}))

const service = await import('../about.service')

const fixture = await createDbTestFixture({
  probe: async (db) => {
    await db.select({ key: forkSettings.key }).from(forkSettings).limit(0)
  },
})

if (fixture.available) {
  beforeEach(async () => {
    await fixture.begin()
    await testDb.delete(forkSettings)
  })
  afterEach(() => fixture.rollback())
  afterAll(() => fixture.close())
}

async function writer() {
  const userId = createId('user') as UserId
  const principalId = createId('principal') as PrincipalId
  await testDb
    .insert(user)
    .values({ id: userId, name: 'Admin', email: `about-${userId}@example.com` })
  await testDb
    .insert(principal)
    .values({ id: principalId, userId, role: 'admin', type: 'user', createdAt: new Date() })
  return {
    principalId,
    audit: { userId, email: 'admin@example.com', role: 'admin' as const, type: 'user' as const },
  }
}

describe.skipIf(!fixture.available)('about service (real Postgres)', () => {
  it('reads as off with a page of defaults before anything is saved', async () => {
    const data = await service.getAboutAdminData()
    expect(data.enabled).toBe(false)
    expect(data.config.navLabel).toBe('About')
    expect(data.images).toEqual({})
    expect(await service.getAboutNav()).toBeNull()
  })

  it('saves the page and audits the change with before and after', async () => {
    const w = await writer()
    const saved = await service.updateAboutConfig(w, {
      navLabel: 'Our story',
      hero: { headline: 'Ship faster', proofPoints: ['SOC 2'] },
      features: { items: [{ icon: 'bolt', title: 'Fast' }] },
    })
    expect(saved.hero.headline).toBe('Ship faster')
    expect((await service.getAboutAdminData()).config.features.items).toEqual([
      { icon: 'bolt', title: 'Fast', description: '' },
    ])
    const rows = await testDb
      .select()
      .from(auditLog)
      .where(eq(auditLog.eventType, 'fork_about.config_updated'))
    expect(rows).toHaveLength(1)
    expect(rows[0]!.targetType).toBe('fork_about')
  })

  it('shows the header tab, with its label, only while the page is on', async () => {
    const w = await writer()
    await service.updateAboutConfig(w, { navLabel: 'Our story' })
    expect(await service.setAboutEnabled(w, true)).toBe(true)
    expect(await service.getAboutNav()).toEqual({ label: 'Our story' })
    expect(await service.setAboutEnabled(w, false)).toBe(false)
    expect(await service.getAboutNav()).toBeNull()
  })

  it('leaves the other fork features alone when it is switched', async () => {
    const w = await writer()
    const { setForkFeature, forkFeatures } = await import('@/lib/server/fork/settings/features')
    await setForkFeature('trust', true, w.principalId)
    await service.setAboutEnabled(w, true)
    expect(await forkFeatures.read()).toMatchObject({ trust: true, about: true })
  })
})

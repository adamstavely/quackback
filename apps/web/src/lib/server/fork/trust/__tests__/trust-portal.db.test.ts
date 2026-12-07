/** The portal page's content: groups hold their own controls, in order; only public fields. */
import { describe, it, expect, vi, beforeEach, afterEach, afterAll } from 'vitest'
import { createDbTestFixture, testDb } from '@/lib/server/__tests__/db-test-fixture'
import {
  forkTrustComplianceItems,
  forkTrustControlGroups,
  forkTrustControls,
  forkTrustDocumentGroups,
  forkTrustDocuments,
} from '@/lib/server/fork/db'

const support = vi.hoisted(() => ({ tickets: true }))
vi.mock('@/lib/server/domains/settings/settings.support', () => ({
  isSupportTicketsEnabled: async () => support.tickets,
}))
vi.mock('@/lib/server/db', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/server/db')>()),
  db: (await import('@/lib/server/__tests__/db-test-fixture')).testDb,
}))

const { buildTrustHubSummary, buildTrustPageContent } = await import('../portal')

const fixture = await createDbTestFixture({
  probe: async (db) => {
    await db.select({ id: forkTrustControls.id }).from(forkTrustControls).limit(0)
  },
})

if (fixture.available) {
  beforeEach(async () => {
    await fixture.begin()
    await clearTrustTables()
  })
  afterEach(() => fixture.rollback())
  afterAll(() => fixture.close())
}

describe.skipIf(!fixture.available)('trust page content (real Postgres)', () => {
  it('puts each control under its group, in position order, without admin fields', async () => {
    const [a, b] = await testDb
      .insert(forkTrustControlGroups)
      .values([
        { name: 'Second', position: 1 },
        { name: 'First', position: 0 },
      ])
      .returning()
    await testDb.insert(forkTrustControls).values([
      { groupId: b!.id, name: 'Later', status: 'in_progress', position: 1 },
      { groupId: b!.id, name: 'Earlier', status: 'in_place', position: 0 },
      { groupId: a!.id, name: 'Other', status: 'not_applicable', position: 0 },
    ])

    const content = await buildTrustPageContent({ principalId: null } as never)
    expect(content.controlGroups.map((g) => g.name)).toEqual(['First', 'Second'])
    expect(content.controlGroups[0]!.controls).toEqual([
      expect.objectContaining({ name: 'Earlier', status: 'in_place' }),
      expect.objectContaining({ name: 'Later', status: 'in_progress' }),
    ])
    expect(Object.keys(content.controlGroups[0]!.controls[0]!).sort()).toEqual(
      ['checkedAt', 'description', 'id', 'name', 'status'].sort()
    )
    expect(content.faq).toEqual([])
  })
})

describe.skipIf(!fixture.available)('trust hub summary (real Postgres)', () => {
  it('counts applicable controls and published documents that have a file', async () => {
    const [group] = await testDb.insert(forkTrustControlGroups).values({ name: 'G' }).returning()
    await testDb.insert(forkTrustControls).values([
      { groupId: group!.id, name: 'A', status: 'in_place' },
      { groupId: group!.id, name: 'B', status: 'in_place' },
      { groupId: group!.id, name: 'C', status: 'in_progress' },
      { groupId: group!.id, name: 'D', status: 'not_applicable' },
    ])
    const [docs] = await testDb.insert(forkTrustDocumentGroups).values({ name: 'R' }).returning()
    await testDb.insert(forkTrustDocuments).values([
      { groupId: docs!.id, title: 'Live', published: true, storageKey: 'fork-trust/a.pdf' },
      { groupId: docs!.id, title: 'No file', published: true },
      { groupId: docs!.id, title: 'Draft', published: false, storageKey: 'fork-trust/b.pdf' },
    ])

    const summary = await buildTrustHubSummary()
    expect(summary).toMatchObject({ controlsInPlace: 2, controlsTotal: 3, documents: 1 })
  })
})

describe.skipIf(!fixture.available)('trust page documents (real Postgres)', () => {
  // Review 2026-11-15, finding 1: only trust.manage downloads a restricted
  // document outright; trust.view (Contributors) asks like everyone else.
  it('offers a restricted document to trust.manage, and a request to trust.view', async () => {
    const [docs] = await testDb.insert(forkTrustDocumentGroups).values({ name: 'R' }).returning()
    await testDb.insert(forkTrustDocuments).values({
      groupId: docs!.id,
      title: 'SOC 2',
      access: 'restricted',
      published: true,
      storageKey: 'fork-trust/a.pdf',
    })
    const actionFor = async (keys: string[]) => {
      const content = await buildTrustPageContent({
        principalId: null,
        permissions: new Set(keys),
      } as never)
      return content.documentGroups[0]!.documents[0]!.action.kind
    }
    expect(await actionFor(['trust.view', 'trust.approve'])).toBe('request')
    expect(await actionFor(['trust.manage'])).toBe('download')
  })

  // Plan 70 §1: a compliance item shows its linked document, as the Documents tab does.
  it('links a compliance item to its document only when the page lists that document', async () => {
    const [docs] = await testDb.insert(forkTrustDocumentGroups).values({ name: 'R' }).returning()
    const [live, draft] = await testDb
      .insert(forkTrustDocuments)
      .values([
        {
          groupId: docs!.id,
          title: 'SOC 2 report',
          access: 'restricted',
          published: true,
          storageKey: 'fork-trust/soc2.pdf',
        },
        { groupId: docs!.id, title: 'Draft ATO', published: false, storageKey: 'fork-trust/a.pdf' },
      ])
      .returning()
    await testDb.insert(forkTrustComplianceItems).values([
      { name: 'SOC 2', label: 'SOC', documentId: live!.id },
      { name: 'ATO', label: 'ATO', documentId: draft!.id, position: 1 },
      { name: 'ISO', label: 'ISO', position: 2 },
    ])
    const content = await buildTrustPageContent({ principalId: null } as never)
    const [soc2, ato, iso] = content.complianceItems
    expect(soc2!.document).toMatchObject({ id: live!.id, action: { kind: 'request' } })
    expect(ato!.document).toBeNull()
    expect(iso!.document).toBeNull()
  })

  // Review 2026-11-15, finding 4: requests ride on support tickets.
  it('points at the security contact instead of a request while support tickets are off', async () => {
    support.tickets = false
    try {
      const [docs] = await testDb.insert(forkTrustDocumentGroups).values({ name: 'R' }).returning()
      await testDb.insert(forkTrustDocuments).values({
        groupId: docs!.id,
        title: 'SOC 2',
        access: 'restricted',
        published: true,
        storageKey: 'fork-trust/a.pdf',
      })
      const content = await buildTrustPageContent({ principalId: null } as never)
      expect(content.documentGroups[0]!.documents[0]!.action).toEqual({
        kind: 'contact',
        email: null,
      })
    } finally {
      support.tickets = true
    }
  })
})

/** Start each test from empty trust tables (inside the test's rolled-back transaction). */
async function clearTrustTables() {
  const t = await import('@/lib/server/fork/db')
  await testDb.delete(t.forkTrustComplianceItems)
  await testDb.delete(t.forkTrustControls)
  await testDb.delete(t.forkTrustControlGroups)
  await testDb.delete(t.forkTrustSubprocessors)
  await testDb.delete(t.forkTrustAccessRequests)
  await testDb.delete(t.forkTrustDocuments)
  await testDb.delete(t.forkTrustDocumentGroups)
}

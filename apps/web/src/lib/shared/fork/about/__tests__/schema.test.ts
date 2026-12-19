import { describe, expect, it } from 'vitest'
import { aboutConfigSchema, aboutImageKeys } from '../schema'
import { aboutImageUrl, isCompleteButton } from '../portal'

describe('About page config (plans/v2/80-about-page.md §3)', () => {
  it('reads an empty value as a whole page of defaults', () => {
    const config = aboutConfigSchema.parse({})
    expect(config.navLabel).toBe('About')
    expect(config.hero).toMatchObject({ headline: '', logoKey: null, proofPoints: [] })
    expect(config.hero.primary).toEqual({ label: '', href: '' })
    expect(config.customers).toMatchObject({ show: false, heading: 'Used by teams at', logos: [] })
    expect(config.features.eyebrow).toBe('Key features')
    expect(config.steps.eyebrow).toBe('How it works')
    expect(config.help).toMatchObject({ show: true, heading: 'Find answers, follow along' })
    expect(config.closing.heading).toBe('')
  })

  it('accepts portal paths and http(s) links, and nothing else, for a button', () => {
    const href = (value: string) =>
      aboutConfigSchema.safeParse({ hero: { primary: { label: 'Go', href: value } } }).success
    expect(href('/hc')).toBe(true)
    expect(href('https://acme.com/start')).toBe(true)
    expect(href('')).toBe(true)
    expect(href('javascript:alert(1)')).toBe(false)
    expect(href('//evil.example')).toBe(false)
    expect(href('mailto:hi@acme.com')).toBe(false)
  })

  it('takes images only from the public portal-images prefix', () => {
    const logo = (key: string) => aboutConfigSchema.safeParse({ hero: { logoKey: key } }).success
    expect(logo('portal-images/2026/12/abc-logo.png')).toBe(true)
    expect(logo('files/2026/12/private.pdf')).toBe(false)
    expect(logo('portal-images/../files/x.png')).toBe(false)
    expect(
      aboutConfigSchema.safeParse({
        customers: { logos: [{ key: 'attachments/x.png', name: 'Acme' }] },
      }).success
    ).toBe(false)
  })

  it('holds lists to their limits', () => {
    const many = (n: number) => Array.from({ length: n }, (_, i) => `Point ${i}`)
    expect(aboutConfigSchema.safeParse({ hero: { proofPoints: many(3) } }).success).toBe(true)
    expect(aboutConfigSchema.safeParse({ hero: { proofPoints: many(4) } }).success).toBe(false)
    const features = Array.from({ length: 6 }, (_, i) => ({ title: `F${i}` }))
    expect(aboutConfigSchema.safeParse({ features: { items: features } }).success).toBe(false)
  })

  it('lists every image a page holds, and maps keys to URLs', () => {
    const config = aboutConfigSchema.parse({
      hero: { logoKey: 'portal-images/a.png', imageKey: 'portal-images/b.png' },
      features: { flagship: { title: 'F', imageKey: 'portal-images/c.png' } },
      customers: { logos: [{ key: 'portal-images/d.png', name: 'D' }] },
    })
    expect(aboutImageKeys(config)).toEqual([
      'portal-images/a.png',
      'portal-images/b.png',
      'portal-images/c.png',
      'portal-images/d.png',
    ])
    expect(aboutImageUrl({ 'portal-images/a.png': '/api/storage/a' }, 'portal-images/a.png')).toBe(
      '/api/storage/a'
    )
    expect(aboutImageUrl({}, 'portal-images/a.png')).toBeNull()
    expect(aboutImageUrl({}, null)).toBeNull()
  })

  it('shows a button only when it has both text and a link', () => {
    expect(isCompleteButton({ label: 'Start', href: '/hc' })).toBe(true)
    expect(isCompleteButton({ label: 'Start', href: '' })).toBe(false)
    expect(isCompleteButton({ label: ' ', href: '/hc' })).toBe(false)
  })
})

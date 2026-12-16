// Fork-owned tables, exported as `@quackback/db/fork`. The migration runner is
// not re-exported: it is reached only through `upgradeDatabase` (seam F-1).
export * from './schema'

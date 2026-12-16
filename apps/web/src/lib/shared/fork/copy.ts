import type { IntlShape, MessageDescriptor } from 'react-intl'

/**
 * Fork copy is English-only (decision D-U3). It still goes through react-intl
 * for ICU formatting (plurals, values), but it is not in upstream's catalogs:
 * the message id is passed here rather than written as an `id:` literal, so
 * upstream's locale guards (`default-messages`, `locale-parity`), which require
 * every catalogued string in all thirteen languages, do not apply, and the
 * locale files never conflict with fork code on an upgrade. The English
 * default is what every reader sees.
 */
export function forkMessage(
  intl: IntlShape,
  id: string,
  english: string,
  values?: Record<string, string | number>
): string {
  return intl.formatMessage({ id, defaultMessage: english }, values)
}

/**
 * A message descriptor for fork copy, for upstream components that take one
 * (the admin rail since 0.17). Built from arguments, like `forkMessage`, so it
 * stays outside the catalogs; `defaultMessage` is what every reader sees.
 * Ids start with `fork.`, which no upstream message area claims, so upstream's
 * area checks never count fork copy as one of theirs.
 */
export function forkDescriptor(id: string, english: string): MessageDescriptor {
  return { id, defaultMessage: english }
}

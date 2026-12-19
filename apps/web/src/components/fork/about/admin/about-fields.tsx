import { useId, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { ArrowDownIcon, ArrowUpIcon, PhotoIcon, TrashIcon } from '@heroicons/react/24/outline'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { uploadAboutImage } from '@/lib/client/fork/about'
import { toastError } from '@/lib/client/error-notice'
import { cn } from '@/lib/shared/utils'
import type { AboutButton } from '@/lib/shared/fork/about/schema'

/** A titled block of the About editor; its id is the side menu's anchor. */
export function AboutSection({
  id,
  title,
  description,
  children,
}: {
  id: string
  title: string
  description?: ReactNode
  children: ReactNode
}): ReactElement {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="flex scroll-mt-4 flex-col rounded-panel border border-border"
    >
      <div className="flex flex-col gap-0.5 border-b border-border/60 px-4 py-3">
        <h2 id={`${id}-title`} className="text-base font-semibold text-foreground">
          {title}
        </h2>
        {description ? <p className="text-xs text-muted-foreground">{description}</p> : null}
      </div>
      <div className="flex flex-col gap-4 px-4 py-4">{children}</div>
    </section>
  )
}

export function TextField({
  label,
  value,
  onChange,
  maxLength,
  hint,
  placeholder,
  multiline = false,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  maxLength: number
  hint?: string
  placeholder?: string
  multiline?: boolean
}): ReactElement {
  const id = useId()
  const hintId = hint ? `${id}-hint` : undefined
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {multiline ? (
        <Textarea
          id={id}
          rows={3}
          maxLength={maxLength}
          placeholder={placeholder}
          aria-describedby={hintId}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <Input
          id={id}
          maxLength={maxLength}
          placeholder={placeholder}
          aria-describedby={hintId}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {hint ? (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

/** A button's text and where it goes; left off the page until both are filled in. */
export function ButtonFields({
  legend,
  value,
  onChange,
}: {
  legend: string
  value: AboutButton
  onChange: (value: AboutButton) => void
}): ReactElement {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-medium text-foreground">{legend}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          label="Button text"
          maxLength={40}
          value={value.label}
          onChange={(label) => onChange({ ...value, label })}
        />
        <TextField
          label="Link"
          maxLength={500}
          placeholder="/hc or https://"
          value={value.href}
          onChange={(href) => onChange({ ...value, href })}
        />
      </div>
    </fieldset>
  )
}

/**
 * An uploaded image: a preview, Upload or Replace, and Remove. The key is what
 * the page saves; `images` maps keys to URLs for the preview.
 */
export function ImageField({
  label,
  hint,
  imageKey,
  url,
  onUploaded,
  onRemove,
  previewClassName = 'h-20 w-32',
}: {
  label: string
  hint?: string
  imageKey: string | null
  url: string | null
  onUploaded: (key: string, url: string) => void
  onRemove: () => void
  previewClassName?: string
}): ReactElement {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  const upload = async (file: File | undefined) => {
    if (!file) return
    setBusy(true)
    try {
      const result = await uploadAboutImage(file)
      onUploaded(result.key, result.url)
    } catch (err) {
      toastError(err, 'Could not upload the image')
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ''
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span id={`${id}-label`} className="text-sm font-medium text-foreground">
        {label}
      </span>
      <div className="flex flex-wrap items-center gap-3">
        <div
          className={cn(
            'flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted/40',
            previewClassName
          )}
        >
          {url ? (
            <img src={url} alt="" className="h-full w-full object-contain" />
          ) : (
            <PhotoIcon aria-hidden className="h-6 w-6 text-muted-foreground" />
          )}
        </div>
        <input
          ref={input}
          id={`${id}-file`}
          type="file"
          accept="image/png,image/jpeg,image/gif,image/webp"
          className="sr-only"
          aria-labelledby={`${id}-label`}
          tabIndex={-1}
          onChange={(e) => void upload(e.target.files?.[0])}
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={busy}
          aria-describedby={hint ? `${id}-hint` : undefined}
          onClick={() => input.current?.click()}
        >
          {busy
            ? 'Uploading…'
            : imageKey
              ? `Replace ${label.toLowerCase()}`
              : `Upload ${label.toLowerCase()}`}
        </Button>
        {imageKey ? (
          <Button type="button" size="sm" variant="ghost" onClick={onRemove}>
            Remove
          </Button>
        ) : null}
      </div>
      {hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

/** Move up, move down and remove for one row of an editable list. */
export function RowControls({
  name,
  index,
  count,
  onMove,
  onRemove,
}: {
  name: string
  index: number
  count: number
  onMove: (from: number, to: number) => void
  onRemove: (index: number) => void
}): ReactElement {
  return (
    <div className="flex shrink-0 items-center gap-1">
      <Button
        type="button"
        size="icon"
        variant="ghost"
        aria-label={`Move ${name} up`}
        disabled={index === 0}
        onClick={() => onMove(index, index - 1)}
      >
        <ArrowUpIcon aria-hidden className="h-4 w-4" />
      </Button>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        aria-label={`Move ${name} down`}
        disabled={index === count - 1}
        onClick={() => onMove(index, index + 1)}
      >
        <ArrowDownIcon aria-hidden className="h-4 w-4" />
      </Button>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        aria-label={`Remove ${name}`}
        onClick={() => onRemove(index)}
      >
        <TrashIcon aria-hidden className="h-4 w-4" />
      </Button>
    </div>
  )
}

/** A list with one item moved. */
export function moved<T>(list: readonly T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return [...list]
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item as T)
  return next
}

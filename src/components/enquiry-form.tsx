'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { FormEvent } from 'react'
import type { FormContent, Locale } from '@/lib/content'

type Field = keyof FormContent['errors']
type Status =
  | 'idle'
  | 'sending'
  | 'success'
  | 'invalid'
  | 'unavailable'
  | 'limited'
  | 'conflict'

const subscribe = () => () => {}
const hydratedSnapshot = () => true
const serverSnapshot = () => false
const inputOrder = [
  'name',
  'location',
  'email',
  'phone',
  'propertyType',
  'message',
]

export function EnquiryForm({
  locale,
  copy,
}: {
  locale: Locale
  copy: FormContent
}) {
  const hydrated = useSyncExternalStore(
    subscribe,
    hydratedSnapshot,
    serverSnapshot,
  )
  const [status, setStatus] = useState<Status>('idle')
  const [invalidFields, setInvalidFields] = useState<string[]>([])
  const formRef = useRef<HTMLFormElement>(null)
  const submitting = useRef(false)
  const attempt = useRef<{ fingerprint: string; id: string } | null>(null)
  const pending = status === 'sending'

  useEffect(() => {
    if (status !== 'invalid') return
    const field = inputOrder.find(
      (name) =>
        invalidFields.includes(name) ||
        (name === 'email' && invalidFields.includes('contact')),
    )
    const control = field ? formRef.current?.elements.namedItem(field) : null
    if (control instanceof HTMLElement) control.focus()
  }, [status, invalidFields])

  function error(field: Field) {
    return invalidFields.includes(field) ? (
      <small id={`${field}-error`} className="field-error">
        {copy.errors[field]}
      </small>
    ) : null
  }

  function attrs(field: Field, hint?: string) {
    const hasError = invalidFields.includes(field)
    return {
      'aria-invalid':
        hasError ||
        (Boolean(hint) && invalidFields.includes('contact')) ||
        undefined,
      'aria-describedby':
        [hint, hasError && `${field}-error`].filter(Boolean).join(' ') ||
        undefined,
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!hydrated || submitting.current) return
    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form))
    submitting.current = true
    setStatus('sending')
    setInvalidFields([])

    try {
      const { enquirySchema } = await import('@/lib/enquiry')
      const data = enquirySchema.safeParse({
        ...values,
        email: String(values.email).trim(),
        phone: String(values.phone).trim(),
        locale,
      })
      if (!data.success) {
        setInvalidFields([
          ...new Set(
            data.error.issues.map((issue) => String(issue.path[0] ?? '')),
          ),
        ])
        setStatus('invalid')
        return
      }

      const fingerprint = JSON.stringify(data.data)
      const requestId =
        attempt.current?.fingerprint === fingerprint
          ? attempt.current.id
          : crypto.randomUUID()
      attempt.current = { fingerprint, id: requestId }
      const response = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data.data, requestId }),
        signal: AbortSignal.timeout(15_000),
      })
      if (response.ok) {
        attempt.current = null
        form.reset()
        setStatus('success')
      } else if (response.status === 400) {
        const result = (await response.json()) as { fields?: string[] }
        setInvalidFields(result.fields ?? [])
        setStatus('invalid')
      } else if (response.status === 409) {
        attempt.current = null
        setStatus('conflict')
      } else {
        setStatus(response.status === 429 ? 'limited' : 'unavailable')
      }
    } catch {
      setStatus('unavailable')
    } finally {
      submitting.current = false
    }
  }

  const requiredMark = <span aria-hidden="true"> *</span>
  const feedback =
    status === 'invalid' ||
    status === 'unavailable' ||
    status === 'limited' ||
    status === 'conflict'
      ? copy[status]
      : null

  return (
    <form
      className="enquiry-form"
      ref={formRef}
      method="post"
      action="/api/enquiries"
      onSubmit={submit}
      noValidate
    >
      <noscript>
        <p className="form-no-script">{copy.noScript}</p>
      </noscript>
      <fieldset
        className="form-grid"
        disabled={!hydrated || pending}
        aria-busy={pending || undefined}
      >
        <p className="wide form-required">{copy.requiredNote}</p>
        <div>
          <label htmlFor="name">
            <span>
              {copy.name}
              {requiredMark}
            </span>
            <input
              id="name"
              name="name"
              autoComplete="name"
              maxLength={100}
              required
              {...attrs('name')}
            />
          </label>
          {error('name')}
        </div>
        <div>
          <label htmlFor="location">
            <span>
              {copy.location}
              {requiredMark}
            </span>
            <input
              id="location"
              name="location"
              autoComplete="address-level2"
              maxLength={120}
              required
              {...attrs('location')}
            />
          </label>
          {error('location')}
        </div>
        <div>
          <label htmlFor="email">
            {copy.email}
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              maxLength={254}
              {...attrs('email', 'contact-hint')}
            />
          </label>
          {error('email')}
        </div>
        <div>
          <label htmlFor="phone">
            {copy.phone}
            <input
              id="phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              maxLength={30}
              {...attrs('phone', 'contact-hint')}
            />
          </label>
          {error('phone')}
        </div>
        <div className="wide form-hint" id="contact-hint">
          {error('contact') ?? copy.hint}
        </div>
        <div className="wide">
          <label htmlFor="propertyType">
            <span>
              {copy.propertyType}
              {requiredMark}
            </span>
            <span className="select-wrap">
              <select
                id="propertyType"
                name="propertyType"
                defaultValue=""
                required
                {...attrs('propertyType')}
              >
                <option value="" disabled>
                  {copy.select}
                </option>
                {Object.entries(copy.types).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </span>
          </label>
          {error('propertyType')}
        </div>
        <div className="wide">
          <label htmlFor="message">
            {copy.message}
            <textarea
              id="message"
              name="message"
              maxLength={1200}
              rows={3}
              {...attrs('message')}
            />
          </label>
          {error('message')}
        </div>
        <div hidden>
          <label htmlFor="website">Website</label>
          <input id="website" name="website" tabIndex={-1} autoComplete="off" />
        </div>
      </fieldset>
      <button
        className="button button-primary"
        disabled={!hydrated}
        aria-disabled={pending || undefined}
        type="submit"
      >
        {pending ? copy.pending : copy.button}
      </button>
      <div role="status" className="form-feedback" data-state={status}>
        {status === 'sending'
          ? copy.pending
          : status === 'success'
            ? copy.success
            : null}
      </div>
      <div role="alert" className="form-feedback" data-state={status}>
        {feedback}
      </div>
    </form>
  )
}

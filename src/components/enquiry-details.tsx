'use client'

import { useId, useRef } from 'react'

type Props = {
  name: string
  fields: { label: string; value: string }[]
  message: string | null
  labels: {
    view: string
    title: string
    message: string
    empty: string
    close: string
    readOnly: string
  }
}

export function EnquiryDetails({ name, fields, message, labels }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const titleId = useId()
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="admin-detail-trigger"
        aria-haspopup="dialog"
        aria-label={`${labels.view}: ${name}`}
        onClick={() => dialog.current?.showModal()}
      >
        {labels.view}
      </button>
      <dialog
        ref={dialog}
        className="admin-detail-dialog"
        aria-labelledby={titleId}
        onClose={() => trigger.current?.focus()}
      >
        <div className="admin-detail-heading">
          <h2 id={titleId}>{labels.title}</h2>
          <button
            type="button"
            className="admin-detail-trigger"
            onClick={() => dialog.current?.close()}
          >
            {labels.close}
          </button>
        </div>
        <dl className="admin-detail-fields">
          {fields.map(({ label, value }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <section className="admin-detail-message">
          <h3>{labels.message}</h3>
          <p>{message?.trim() ? message : labels.empty}</p>
        </section>
        <p className="admin-detail-note">{labels.readOnly}</p>
      </dialog>
    </>
  )
}

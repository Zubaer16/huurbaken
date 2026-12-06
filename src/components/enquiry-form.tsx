"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import type { FormContent, Locale } from "@/lib/content";

type Field = keyof FormContent["errors"];
type Status = "idle" | "sending" | "success" | "invalid" | "unavailable" | "limited";

export function EnquiryForm({ locale, copy }: { locale: Locale; copy: FormContent }) {
  const [status, setStatus] = useState<Status>("idle");
  const [invalidFields, setInvalidFields] = useState<string[]>([]);
  const submitting = useRef(false);
  const attempt = useRef<{ fingerprint: string; id: string } | null>(null);

  function error(field: Field) {
    return invalidFields.includes(field) ? <small id={`${field}-error`} className="field-error">{copy.errors[field]}</small> : null;
  }

  function attrs(field: Field, hint?: string) {
    const hasError = invalidFields.includes(field);
    return {
      "aria-invalid": hasError || (Boolean(hint) && invalidFields.includes("contact")) || undefined,
      "aria-describedby": [hint, hasError && `${field}-error`].filter(Boolean).join(" ") || undefined,
    };
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    submitting.current = true;
    setStatus("sending");
    setInvalidFields([]);

    try {
      const { enquirySchema } = await import("@/lib/enquiry");
      const data = enquirySchema.safeParse({
        ...values, email: String(values.email).trim(), phone: String(values.phone).trim(), locale,
      });
      if (!data.success) {
        setInvalidFields([...new Set(data.error.issues.map((issue) => String(issue.path[0] ?? "")))]);
        setStatus("invalid");
        return;
      }

      const fingerprint = JSON.stringify(data.data);
      const requestId = attempt.current?.fingerprint === fingerprint ? attempt.current.id : crypto.randomUUID();
      attempt.current = { fingerprint, id: requestId };
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data.data, requestId }),
      });
      if (response.ok) {
        attempt.current = null;
        form.reset();
        setStatus("success");
      } else if (response.status === 400) {
        const data = await response.json() as { fields?: string[] };
        setInvalidFields(data.fields ?? []);
        setStatus("invalid");
      } else if (response.status === 429) {
        setStatus("limited");
      } else {
        setStatus("unavailable");
      }
    } catch {
      setStatus("unavailable");
    } finally {
      submitting.current = false;
    }
  }

  return (
    <form className="enquiry-form" onSubmit={submit} noValidate>
      <div className="form-grid">
        <div>
          <label htmlFor="name">
            {copy.name}
            <input id="name" name="name" autoComplete="name" maxLength={100} required {...attrs("name")} />
          </label>
          {error("name")}
        </div>
        <div>
          <label htmlFor="location">
            {copy.location}
            <input id="location" name="location" autoComplete="address-level2" maxLength={120} required {...attrs("location")} />
          </label>
          {error("location")}
        </div>
        <div>
          <label htmlFor="email">
            {copy.email}
            <input id="email" name="email" type="email" autoComplete="email" maxLength={254} {...attrs("email", "contact-hint")} />
          </label>
          {error("email")}
        </div>
        <div>
          <label htmlFor="phone">
            {copy.phone}
            <input id="phone" name="phone" type="tel" autoComplete="tel" maxLength={30} {...attrs("phone", "contact-hint")} />
          </label>
          {error("phone")}
        </div>
        <div className="wide form-hint" id="contact-hint">{error("contact") ?? copy.hint}</div>
        <div className="wide">
          <label htmlFor="propertyType">
            {copy.propertyType}
            <span className="select-wrap">
              <select id="propertyType" name="propertyType" defaultValue="" required {...attrs("propertyType")}>
                <option value="" disabled>{copy.select}</option>
                {Object.entries(copy.types).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </span>
          </label>
          {error("propertyType")}
        </div>
        <div className="wide">
          <label htmlFor="message">
            {copy.message}
            <textarea id="message" name="message" maxLength={1200} rows={3} {...attrs("message")} />
          </label>
          {error("message")}
        </div>
        <div hidden><label htmlFor="website">Website</label><input id="website" name="website" tabIndex={-1} autoComplete="off" /></div>
      </div>
      <button className="button button-primary" disabled={status === "sending"} type="submit">
        {status === "sending" ? copy.pending : copy.button}
      </button>
      <div aria-live="polite" role="status" className="form-feedback" data-state={status}>
        {status === "success" || status === "invalid" || status === "unavailable" || status === "limited" ? copy[status] : null}
      </div>
    </form>
  );
}

import type { EnquiryRow } from './repository'
import type { adminCopy } from '../../lib/admin'
// Quote every field, escape quotes, and prevent spreadsheet formula execution
// (including whitespace/control prefixes). No raw HTML or spreadsheet formula.
export function csvCell(value: string | null) {
  const text = value ?? ''
  const safe =
    /^[\t\r\n]/.test(text) ||
    /^[\s\u0000-\u001f\uFEFF]*[=+\-@＝＋－＠]/u.test(text)
      ? `'${text}`
      : text
  return `"${safe.replace(/"/g, '""')}"`
}

export function adminCsv(
  rows: EnquiryRow[],
  copy: (typeof adminCopy)[keyof typeof adminCopy],
) {
  const records = rows.map((row) => [
    row.name,
    row.email,
    row.phone,
    row.location,
    copy.types[row.property_type as keyof typeof copy.types] ??
      row.property_type,
    copy.languages[row.locale],
    row.created_at.toISOString(),
    row.message,
  ])
  return (
    [[...copy.headers, copy.message], ...records]
      .map((record) => record.map(csvCell).join(','))
      .join('\r\n') + '\r\n'
  )
}

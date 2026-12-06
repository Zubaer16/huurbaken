import type { ReviewRow } from './repository'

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

export function reviewCsv(rows: ReviewRow[]) {
  const header = [
    'Name',
    'Email',
    'Phone',
    'Town or postcode',
    'Property type',
    'Language',
    'Submitted at (UTC)',
  ]
  const records = rows.map((row) => [
    row.name,
    row.email,
    row.phone,
    row.location,
    row.property_type,
    row.locale,
    row.created_at.toISOString(),
  ])
  return (
    [header, ...records]
      .map((record) => record.map(csvCell).join(','))
      .join('\r\n') + '\r\n'
  )
}

import type { RiceFeature } from '@/types/rice'

const CSV_FORMULA_TRIGGERS = /^[=+\-@\t\r]/

function escapeCsvField(value: string | number): string {
  let str = String(value)
  // Prevent CSV formula injection (Excel/Sheets execute leading = + - @ tab as formulas)
  if (CSV_FORMULA_TRIGGERS.test(str)) {
    str = `'${str}`
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

function formatIsoDate(timestamp: number): string {
  const d = new Date(timestamp)
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

function buildTitle(description: string): string {
  const singleLine = description.replace(/[\r\n]+/g, ' ').trim()
  return singleLine.slice(0, 60)
}

function buildDescription(description: string): string {
  return description.replace(/[\r\n]+/g, ' ')
}

export function exportToCsv(features: RiceFeature[]): void {
  const header = ['Title', 'Description', 'Reach', 'Impact', 'Confidence', 'Effort', 'Score', 'CreatedAt']
  const rows = features.map((f) => [
    buildTitle(f.description),
    buildDescription(f.description),
    f.scores.reach.value,
    f.scores.impact.value,
    f.scores.confidence.value,
    f.scores.effort.value,
    f.scores.score,
    formatIsoDate(f.createdAt),
  ])

  const csv = [header, ...rows]
    .map((row) => row.map(escapeCsvField).join(','))
    .join('\r\n')

  const today = formatIsoDate(Date.now())
  const filename = `po-toolkit-export-${today}.csv`

  if (typeof window === 'undefined' || typeof document === 'undefined') return

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

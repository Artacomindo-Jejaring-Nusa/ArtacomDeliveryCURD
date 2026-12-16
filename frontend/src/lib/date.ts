import { format, parseISO } from 'date-fns'
import { id } from 'date-fns/locale'

const JAKARTA_TZ = 'Asia/Jakarta'

export function formatDateShort(dateString: string): string {
  if (!dateString) return '-'
  const parsed = parseISO(dateString.length === 10 ? `${dateString}T00:00:00` : dateString)
  if (Number.isNaN(parsed.getTime())) return dateString
  return format(parsed, 'd MMM yyyy', { locale: id })
}

export function formatDateLongJakarta(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: JAKARTA_TZ,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

export function formatClockWib(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: JAKARTA_TZ,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date)

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00'
  return `${get('hour')}:${get('minute')}:${get('second')}`
}

export function formatTimeShortWib(isoString: string): string {
  const parsed = new Date(isoString)
  if (Number.isNaN(parsed.getTime())) return '--:--'
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: JAKARTA_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(parsed)

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00'
  return `${get('hour')}:${get('minute')}`
}

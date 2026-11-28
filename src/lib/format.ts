/** Display only: the server sends Decimal strings and remains the source of truth for money. */
export function formatMoney(value: string | number): string {
  const n = typeof value === 'string' ? Number(value) : value
  if (!Number.isFinite(n)) return String(value)
  return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 }).format(n)
}

import { useState } from 'react'
import { localToday, useRentPeriod } from '../lib/rent-period'
import { useT } from '../lib/i18n'
import { useSlug } from '../lib/shop-context'

const addDays = (date: string, days: number): string => {
  const d = new Date(`${date}T00:00:00`)
  d.setDate(d.getDate() + days)
  return d.toLocaleDateString('en-CA')
}

interface Props {
  /** Priced days, from the server (shown once the dates are accepted) */
  days?: number
  /** The rental cart has lines: changing the dates empties it */
  cartHasLines?: boolean
}

/**
 * The two dates of a rental (native date fields). The period is kept per shop; the server
 * validates it (30 days at most, not in the past) and tells the number of priced days.
 */
export function PeriodPicker({ days, cartHasLines = false }: Props) {
  const t = useT()
  const slug = useSlug()
  const { period, setPeriod } = useRentPeriod(slug)
  const [start, setStart] = useState(period?.startDate ?? '')
  const [end, setEnd] = useState(period?.endDate ?? '')
  const today = localToday()

  const apply = (nextStart: string, nextEnd: string) => {
    setStart(nextStart)
    setEnd(nextEnd)
    // Only a full, ordered pair becomes the period; the server checks the limits
    setPeriod(nextStart && nextEnd && nextEnd > nextStart ? { startDate: nextStart, endDate: nextEnd } : null)
  }

  return (
    <div className="period">
      <div className="period-fields">
        <label>
          {t('rentFrom')}
          <input
            className="input"
            type="date"
            min={today}
            value={start}
            onChange={(e) => {
              const value = e.target.value
              // Keep the end after the start
              apply(value, end && value && end <= value ? addDays(value, 1) : end)
            }}
          />
        </label>
        <label>
          {t('rentTo')}
          <input
            className="input"
            type="date"
            min={start ? addDays(start, 1) : today}
            value={end}
            onChange={(e) => apply(start, e.target.value)}
          />
        </label>
      </div>
      {period && days !== undefined ? (
        <div className="hint">{t('rentDays', { n: days })}</div>
      ) : (
        <div className="hint">{t('rentPickDates')}</div>
      )}
      {cartHasLines && <div className="hint">{t('rentResetNote')}</div>}
    </div>
  )
}

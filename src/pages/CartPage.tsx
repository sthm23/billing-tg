import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ActionBar } from '../components/ActionBar'
import { BackButton } from '../components/BackButton'
import { Stepper } from '../components/Stepper'
import { ApiError, shopApi } from '../lib/api'
import { useCart, type CartMode } from '../lib/cart'
import { errorMessage } from '../lib/errors'
import { formatMoney } from '../lib/format'
import { localName, useLang, useT } from '../lib/i18n'
import { useRentPeriod } from '../lib/rent-period'
import { useShop, useSlug } from '../lib/shop-context'
import { haptic } from '../lib/telegram'
import type { CreatedRequest } from '../lib/types'

interface Form {
  fullName: string
  phone: string
  region: string
  district: string
  comment: string
}

const emptyForm: Form = { fullName: '', phone: '+998', region: '', district: '', comment: '' }
const formKey = (slug: string) => `form:${slug}`

function loadForm(slug: string): Form {
  try {
    const raw = localStorage.getItem(formKey(slug))
    // The comment is per request, the rest is remembered for the next one.
    if (raw) return { ...emptyForm, ...(JSON.parse(raw) as Partial<Form>), comment: '' }
  } catch {
    // storage unavailable: start with an empty form
  }
  return emptyForm
}

/** "+998 90 123 45 67" / "901234567" → "+998901234567"; null when it is not a full number. */
function normalizePhone(input: string): string | null {
  let digits = input.replace(/\D/g, '')
  if (digits.length === 9) digits = `998${digits}`
  return digits.length === 12 && digits.startsWith('998') ? `+${digits}` : null
}

/** The sale cart, or (`mode="rent"`) the rental cart with the chosen period. */
export function CartPage({ mode = 'sale' }: { mode?: CartMode }) {
  const t = useT()
  const lang = useLang()
  const slug = useSlug()
  const shop = useShop()
  const cart = useCart(slug, mode)
  const rent = mode === 'rent'
  const base = rent ? `/${slug}/rent` : `/${slug}`
  const { period } = useRentPeriod(slug)
  // Priced days come from the server (the catalog answer carries the period it accepted)
  const periodInfo = useQuery({
    queryKey: ['rent-period', slug, period?.startDate, period?.endDate],
    queryFn: () =>
      shopApi.rentalProducts(slug, {
        currentPage: 1,
        pageSize: 1,
        startDate: period?.startDate,
        endDate: period?.endDate,
      }),
    enabled: rent && period !== null,
  })
  const days = periodInfo.data?.period?.days
  const [form, setForm] = useState<Form>(() => loadForm(slug))
  const [touched, setTouched] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [done, setDone] = useState<CreatedRequest | null>(null)

  const submit = useMutation({
    mutationFn: (body: Parameters<typeof shopApi.createRequest>[1]) => shopApi.createRequest(slug, body),
    onSuccess: (created) => {
      try {
        const { fullName, phone, region, district } = form
        localStorage.setItem(formKey(slug), JSON.stringify({ fullName, phone, region, district }))
      } catch {
        // not remembering is fine
      }
      cart.clear()
      haptic('success')
      setDone(created)
    },
    onError: (error) => {
      haptic('error')
      if (error instanceof ApiError && error.code === 'ITEMS_UNAVAILABLE' && error.variantIds) {
        cart.remove(error.variantIds)
      }
      setMessage(errorMessage(t, error))
    },
  })

  if (done) {
    return (
      <div className="status">
        <h2>{t(rent ? 'rentDoneTitle' : 'doneTitle', { n: done.number })}</h2>
        <p>{t(rent ? 'rentDoneText' : 'doneText')}</p>
        <Link className="btn" to={base} replace>
          {t('done')}
        </Link>
      </div>
    )
  }

  if (cart.lines.length === 0) {
    return (
      <div className="status">
        <BackButton />
        <p>{t('cartEmpty')}</p>
        <Link className="btn" to={base} replace>
          {t('toCatalog')}
        </Link>
      </div>
    )
  }

  const phone = normalizePhone(form.phone)
  const valid =
    form.fullName.trim().length > 0 && phone !== null && form.region !== '' && form.district.trim().length > 0
  // Display only: the store re-prices every line from its own catalog.
  const total = cart.lines.reduce((sum, l) => sum + Number(l.price) * l.quantity, 0)
  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }))

  const onSubmit = () => {
    setTouched(true)
    setMessage(null)
    if (!valid || phone === null) return
    if (rent && period === null) {
      setMessage(t('chooseDatesFirst'))
      return
    }
    submit.mutate({
      ...(rent && period ? { kind: 'RENTAL' as const, startDate: period.startDate, endDate: period.endDate } : {}),
      items: cart.lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
      fullName: form.fullName.trim(),
      phone,
      region: form.region,
      district: form.district.trim(),
      comment: form.comment.trim() || undefined,
    })
  }

  return (
    <div className="page">
      <BackButton />
      <header className="header">
        <h1>{t(rent ? 'rentCart' : 'cart')}</h1>
        {rent && period && (
          <div className="hint">
            {period.startDate} → {period.endDate}
            {days !== undefined ? ` · ${t('rentDays', { n: days })}` : ''}
          </div>
        )}
      </header>

      <div className="lines">
        {cart.lines.map((l) => (
          <div key={l.variantId} className="line">
            <div className="thumb small">{l.imageUrl && <img src={l.imageUrl} alt="" />}</div>
            <div className="line-body">
              <div className="card-title">{l.name}</div>
              {l.label && <div className="hint">{l.label}</div>}
              <div className="price">
                {formatMoney(l.price)} {t('currency')}
              </div>
              <div className="row">
                <Stepper value={l.quantity} max={l.max} onChange={(q) => cart.setQuantity(l.variantId, q)} />
                <button className="link" onClick={() => cart.setQuantity(l.variantId, 0)}>
                  {t('remove')}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="total">
        <div className="row">
          <strong>{t('total')}</strong>
          <strong>
            {formatMoney(total)} {t('currency')}
          </strong>
        </div>
        <div className="hint">{t(rent ? 'rentTotalNote' : 'totalNote')}</div>
      </div>

      <h2 className="section">{t('yourData')}</h2>
      <div className="form">
        <label>
          {t('fullName')}
          <input
            className="input"
            autoComplete="name"
            value={form.fullName}
            onChange={(e) => set({ fullName: e.target.value })}
          />
        </label>
        <label>
          {t('phone')}
          <input
            className="input"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={form.phone}
            onChange={(e) => set({ phone: e.target.value })}
          />
          {touched && phone === null && <span className="error">{t('badPhone')}</span>}
        </label>
        <label>
          {t('region')}
          <select className="input" value={form.region} onChange={(e) => set({ region: e.target.value })}>
            <option value="">{t('regionPick')}</option>
            {shop.regions.map((r) => (
              <option key={r.code} value={r.code}>
                {localName(lang, r.ru, r.uz)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('district')}
          <input className="input" value={form.district} onChange={(e) => set({ district: e.target.value })} />
        </label>
        <label>
          {t('comment')}
          <textarea
            className="input"
            rows={2}
            maxLength={500}
            value={form.comment}
            onChange={(e) => set({ comment: e.target.value })}
          />
        </label>
        {touched && !valid && phone !== null && <span className="error">{t('fillAll')}</span>}
        {message && (
          <div className="error" role="alert">
            {message}
          </div>
        )}
      </div>

      <ActionBar text={submit.isPending ? t('sending') : t('submit')} loading={submit.isPending} onClick={onSubmit} />
    </div>
  )
}

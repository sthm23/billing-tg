import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ActionBar } from '../components/ActionBar'
import { BackButton } from '../components/BackButton'
import { PeriodPicker } from '../components/PeriodPicker'
import { ErrorState, Loading } from '../components/Status'
import { Stepper } from '../components/Stepper'
import { shopApi } from '../lib/api'
import { useCart } from '../lib/cart'
import { errorMessage } from '../lib/errors'
import { formatMoney } from '../lib/format'
import { localName, useLang, useT } from '../lib/i18n'
import { useRentPeriod } from '../lib/rent-period'
import { useSlug } from '../lib/shop-context'
import type { Lang } from '../lib/telegram'
import type { RentalVariant } from '../lib/types'

function variantLabel(lang: Lang, v: RentalVariant): string {
  return v.attributes
    .map((a) => `${localName(lang, a.name, a.nameUz)}: ${a.value}${a.unit ? ` ${a.unit}` : ''}`)
    .join(', ')
}

export function RentProductPage() {
  const t = useT()
  const lang = useLang()
  const slug = useSlug()
  const { id = '' } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const cart = useCart(slug, 'rent')
  const { period } = useRentPeriod(slug)
  const [picked, setPicked] = useState<string | undefined>()

  const product = useQuery({
    queryKey: ['rent-product', slug, id, period?.startDate, period?.endDate],
    queryFn: () => shopApi.rentalProduct(slug, id, { startDate: period?.startDate, endDate: period?.endDate }),
  })

  if (product.isPending) return <Loading />
  if (product.isError) {
    return (
      <>
        <BackButton />
        <ErrorState text={errorMessage(t, product.error)} onRetry={() => void product.refetch()} />
      </>
    )
  }

  const p = product.data
  // A single variant needs no choice.
  const selectedId = picked ?? (p.variants.length === 1 ? p.variants[0].id : undefined)
  const selected = p.variants.find((v) => v.id === selectedId)
  const line = cart.lines.find((l) => l.variantId === selectedId)
  // Items busy on the dates cannot be added; without dates the price for the period is unknown
  const canAdd = !!selected && period !== null && selected.periodPrice !== null && selected.isAvailable !== false

  const addSelected = () => {
    if (!selected || !canAdd || selected.periodPrice === null) return
    cart.add({
      variantId: selected.id,
      productId: p.id,
      name: p.name,
      label: variantLabel(lang, selected),
      price: selected.periodPrice,
      imageUrl: p.images[0] ?? null,
      // Free units on the dates cap the stepper; the salon checks the booking on confirmation
      max: Math.max(selected.available ?? 1, 1),
    })
  }

  return (
    <div className="page">
      <BackButton />
      {p.images.length > 0 && (
        <div className="gallery">
          {p.images.map((src) => (
            <img key={src} src={src} alt="" />
          ))}
        </div>
      )}
      <div className="details">
        <h1>{p.name}</h1>
        {(p.brand || p.category) && (
          <div className="hint">
            {[p.brand, p.category && localName(lang, p.category.name, p.category.nameUz)].filter(Boolean).join(' · ')}
          </div>
        )}
        {p.description && <p className="description">{p.description}</p>}

        <h2>{t('rentPeriod')}</h2>
        <PeriodPicker days={p.period?.days} cartHasLines={cart.count > 0} />

        <h2>{t('chooseVariant')}</h2>
        <div className="variants">
          {p.variants.map((v) => {
            const inCart = cart.lines.find((l) => l.variantId === v.id)
            const busy = v.isAvailable === false
            return (
              <label key={v.id} className={`variant${v.id === selectedId ? ' selected' : ''}${busy ? ' muted' : ''}`}>
                <input
                  type="radio"
                  name="variant"
                  checked={v.id === selectedId}
                  disabled={busy}
                  onChange={() => setPicked(v.id)}
                />
                <div className="variant-info">
                  <div>{variantLabel(lang, v) || p.name}</div>
                  {v.isAvailable !== null && (
                    <div className={busy ? 'hint out' : 'hint'}>
                      {busy ? t('rentBusy') : t('rentAvailable', { n: v.available ?? 0 })}
                    </div>
                  )}
                </div>
                <div className="price">
                  {v.periodPrice !== null
                    ? `${formatMoney(v.periodPrice)} ${t('currency')}`
                    : t('rentPerDay', { price: `${formatMoney(v.pricePerDay)} ${t('currency')}` })}
                </div>
                {inCart && <span className="badge">{t('inCart', { n: inCart.quantity })}</span>}
              </label>
            )
          })}
        </div>

        {line && (
          <div className="row">
            <span>{t('inCart', { n: line.quantity })}</span>
            <Stepper value={line.quantity} max={line.max} onChange={(q) => cart.setQuantity(line.variantId, q)} />
          </div>
        )}
      </div>

      {line ? (
        <ActionBar text={`${t('rentCart')} · ${cart.count}`} onClick={() => void navigate(`/${slug}/rent/cart`)} />
      ) : (
        <ActionBar text={period === null ? t('chooseDatesFirst') : t('addToCart')} disabled={!canAdd} onClick={addSelected} />
      )}
    </div>
  )
}

import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ActionBar } from '../components/ActionBar'
import { BackButton } from '../components/BackButton'
import { ErrorState, Loading } from '../components/Status'
import { Stepper } from '../components/Stepper'
import { shopApi } from '../lib/api'
import { useCart } from '../lib/cart'
import { errorMessage } from '../lib/errors'
import { formatMoney } from '../lib/format'
import { localName, useLang, useT, type TFn } from '../lib/i18n'
import { useSlug } from '../lib/shop-context'
import type { Lang } from '../lib/telegram'
import type { ProductVariant } from '../lib/types'

function variantLabel(lang: Lang, v: ProductVariant): string {
  return v.attributes
    .map((a) => `${localName(lang, a.name, a.nameUz)}: ${a.value}${a.unit ? ` ${a.unit}` : ''}`)
    .join(', ')
}

function stockText(t: TFn, v: ProductVariant): string {
  return v.inStock ? t('inStock', { n: v.quantity }) : t('outOfStock')
}

export function ProductPage() {
  const t = useT()
  const lang = useLang()
  const slug = useSlug()
  const { id = '' } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const cart = useCart(slug)
  const [picked, setPicked] = useState<string | undefined>()

  const product = useQuery({ queryKey: ['product', slug, id], queryFn: () => shopApi.product(slug, id) })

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

  const addSelected = () => {
    if (!selected || !selected.inStock) return
    cart.add({
      variantId: selected.id,
      productId: p.id,
      name: p.name,
      label: variantLabel(lang, selected),
      price: selected.price,
      imageUrl: p.images[0] ?? null,
      max: selected.quantity,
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
        {(p.brand || p.category) && <div className="hint">{[p.brand, p.category && localName(lang, p.category.name, p.category.nameUz)].filter(Boolean).join(' · ')}</div>}
        {p.description && <p className="description">{p.description}</p>}

        <h2>{t('chooseVariant')}</h2>
        <div className="variants">
          {p.variants.map((v) => {
            const inCart = cart.lines.find((l) => l.variantId === v.id)
            return (
              <label key={v.id} className={`variant${v.id === selectedId ? ' selected' : ''}${v.inStock ? '' : ' muted'}`}>
                <input
                  type="radio"
                  name="variant"
                  checked={v.id === selectedId}
                  disabled={!v.inStock}
                  onChange={() => setPicked(v.id)}
                />
                <div className="variant-info">
                  <div>{variantLabel(lang, v) || p.name}</div>
                  <div className={v.inStock ? 'hint' : 'hint out'}>{stockText(t, v)}</div>
                </div>
                <div className="price">
                  {formatMoney(v.price)} {t('currency')}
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
        <ActionBar text={`${t('toCart')} · ${cart.count}`} onClick={() => void navigate(`/${slug}/cart`)} />
      ) : (
        <ActionBar text={t('addToCart')} disabled={!selected || !selected.inStock} onClick={addSelected} />
      )}
    </div>
  )
}

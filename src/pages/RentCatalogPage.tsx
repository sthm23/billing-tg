import { useInfiniteQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ActionBar } from '../components/ActionBar'
import { ModeTabs } from '../components/ModeTabs'
import { PeriodPicker } from '../components/PeriodPicker'
import { Empty, ErrorState, Loading } from '../components/Status'
import { shopApi } from '../lib/api'
import { useCart } from '../lib/cart'
import { errorMessage } from '../lib/errors'
import { formatMoney } from '../lib/format'
import { localName, useLang, useT, type TFn } from '../lib/i18n'
import { useRentPeriod } from '../lib/rent-period'
import { useShop, useSlug } from '../lib/shop-context'
import type { RentalProductListItem } from '../lib/types'

const PAGE_SIZE = 20

function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms)
    return () => clearTimeout(id)
  }, [value, ms])
  return debounced
}

/** Price for the chosen period when there is one, otherwise per day. All numbers come from the server. */
function priceText(p: RentalProductListItem, t: TFn): string {
  const unit = t('currency')
  if (p.periodPriceFrom !== null) {
    const from = `${formatMoney(p.periodPriceFrom)} ${unit}`
    return p.periodPriceTo !== null && p.periodPriceTo !== p.periodPriceFrom ? t('rentPriceFrom', { price: from }) : from
  }
  const perDay = t('rentPerDay', { price: `${formatMoney(p.pricePerDayFrom)} ${unit}` })
  return p.pricePerDayTo !== p.pricePerDayFrom ? t('rentPriceFrom', { price: perDay }) : perDay
}

export function RentCatalogPage() {
  const t = useT()
  const lang = useLang()
  const slug = useSlug()
  const shop = useShop()
  const navigate = useNavigate()
  const cart = useCart(slug, 'rent')
  const { period } = useRentPeriod(slug)
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState<string | undefined>()
  const debounced = useDebounced(search.trim(), 300)

  const products = useInfiniteQuery({
    queryKey: ['rent-products', slug, debounced, categoryId, period?.startDate, period?.endDate],
    queryFn: ({ pageParam }) =>
      shopApi.rentalProducts(slug, {
        search: debounced || undefined,
        categoryId,
        currentPage: pageParam,
        pageSize: PAGE_SIZE,
        startDate: period?.startDate,
        endDate: period?.endDate,
      }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.currentPage * last.pageSize < last.total ? last.currentPage + 1 : undefined),
  })

  const items = products.data?.pages.flatMap((p) => p.data) ?? []
  const days = products.data?.pages[0]?.period?.days

  return (
    <div className="page">
      <header className="header">
        <h1>{shop.name}</h1>
        <ModeTabs />
        <PeriodPicker days={days} cartHasLines={cart.count > 0} />
        <input
          className="input"
          type="search"
          placeholder={t('search')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {shop.rentalCategories.length > 0 && (
          <div className="chips">
            <button className={categoryId === undefined ? 'chip active' : 'chip'} onClick={() => setCategoryId(undefined)}>
              {t('allCategories')}
            </button>
            {shop.rentalCategories.map((c) => (
              <button
                key={c.id}
                className={categoryId === c.id ? 'chip active' : 'chip'}
                onClick={() => setCategoryId(c.id)}
              >
                {localName(lang, c.name, c.nameUz)}
              </button>
            ))}
          </div>
        )}
      </header>

      {products.isPending ? (
        <Loading />
      ) : products.isError ? (
        <ErrorState text={errorMessage(t, products.error)} onRetry={() => void products.refetch()} />
      ) : items.length === 0 ? (
        <Empty text={t('empty')} />
      ) : (
        <>
          <div className="grid">
            {items.map((p) => (
              <Link key={p.id} to={`/${slug}/rent/p/${p.id}`} className={p.isAvailable === false ? 'card muted' : 'card'}>
                <div className="thumb">{p.imageUrl && <img src={p.imageUrl} alt="" loading="lazy" />}</div>
                <div className="card-body">
                  <div className="card-title">{p.name}</div>
                  {p.brand && <div className="hint">{p.brand}</div>}
                  <div className="price">{priceText(p, t)}</div>
                  {p.isAvailable !== null && (
                    <div className={p.isAvailable ? 'hint' : 'hint out'}>
                      {p.isAvailable ? t('rentAvailable', { n: p.available ?? 0 }) : t('rentBusy')}
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
          {products.hasNextPage && (
            <button className="btn more" disabled={products.isFetchingNextPage} onClick={() => void products.fetchNextPage()}>
              {products.isFetchingNextPage ? t('loading') : t('loadMore')}
            </button>
          )}
        </>
      )}

      {cart.count > 0 && (
        <ActionBar text={`${t('rentCart')} · ${cart.count}`} onClick={() => void navigate(`/${slug}/rent/cart`)} />
      )}
    </div>
  )
}

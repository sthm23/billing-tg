import { useInfiniteQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ActionBar } from '../components/ActionBar'
import { ModeTabs } from '../components/ModeTabs'
import { Empty, ErrorState, Loading } from '../components/Status'
import { shopApi } from '../lib/api'
import { useCart } from '../lib/cart'
import { errorMessage } from '../lib/errors'
import { formatMoney } from '../lib/format'
import { localName, useLang, useT } from '../lib/i18n'
import { useShop, useSlug } from '../lib/shop-context'
import type { ProductListItem } from '../lib/types'

const PAGE_SIZE = 20

function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms)
    return () => clearTimeout(id)
  }, [value, ms])
  return debounced
}

function priceText(p: ProductListItem, t: ReturnType<typeof useT>): string | null {
  if (p.priceFrom === null) return null
  const unit = t('currency')
  if (p.priceTo !== null && p.priceTo !== p.priceFrom) {
    return t('priceFrom', { price: `${formatMoney(p.priceFrom)} ${unit}` })
  }
  return `${formatMoney(p.priceFrom)} ${unit}`
}

export function CatalogPage() {
  const t = useT()
  const lang = useLang()
  const slug = useSlug()
  const shop = useShop()
  const navigate = useNavigate()
  const cart = useCart(slug)
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState<string | undefined>()
  const debounced = useDebounced(search.trim(), 300)

  const products = useInfiniteQuery({
    queryKey: ['products', slug, debounced, categoryId],
    queryFn: ({ pageParam }) =>
      shopApi.products(slug, { search: debounced || undefined, categoryId, currentPage: pageParam, pageSize: PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.currentPage * last.pageSize < last.total ? last.currentPage + 1 : undefined),
  })

  const items = products.data?.pages.flatMap((p) => p.data) ?? []

  return (
    <div className="page">
      <header className="header">
        <h1>{shop.name}</h1>
        <ModeTabs />
        <input
          className="input"
          type="search"
          placeholder={t('search')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {shop.categories.length > 0 && (
          <div className="chips">
            <button className={categoryId === undefined ? 'chip active' : 'chip'} onClick={() => setCategoryId(undefined)}>
              {t('allCategories')}
            </button>
            {shop.categories.map((c) => (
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
              <Link key={p.id} to={`/${slug}/p/${p.id}`} className={p.inStock ? 'card' : 'card muted'}>
                <div className="thumb">{p.imageUrl && <img src={p.imageUrl} alt="" loading="lazy" />}</div>
                <div className="card-body">
                  <div className="card-title">{p.name}</div>
                  {p.brand && <div className="hint">{p.brand}</div>}
                  <div className="price">{priceText(p, t)}</div>
                  <div className={p.inStock ? 'hint' : 'hint out'}>
                    {p.inStock ? t('inStock', { n: p.quantity }) : t('outOfStock')}
                  </div>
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

      {cart.count > 0 && <ActionBar text={`${t('toCart')} · ${cart.count}`} onClick={() => void navigate(`/${slug}/cart`)} />}
    </div>
  )
}

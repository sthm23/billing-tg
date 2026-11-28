import { useQuery } from '@tanstack/react-query'
import { Outlet, useParams } from 'react-router-dom'
import { Empty, ErrorState, Loading } from '../components/Status'
import { shopApi } from '../lib/api'
import { errorMessage } from '../lib/errors'
import { useT } from '../lib/i18n'
import { initData } from '../lib/telegram'

/** Loads the shop (name, categories, regions) for the slug in the URL and hands it to the pages. */
export function ShopLayout() {
  const t = useT()
  const { slug = '' } = useParams<{ slug: string }>()
  const shop = useQuery({
    queryKey: ['shop', slug],
    queryFn: () => shopApi.shop(slug),
    enabled: initData !== '',
  })

  if (initData === '') {
    return (
      <div className="status">
        <h2>{t('noTelegram')}</h2>
        <p>{t('noTelegramText')}</p>
      </div>
    )
  }
  if (shop.isPending) return <Loading />
  if (shop.isError) return <ErrorState text={errorMessage(t, shop.error)} onRetry={() => void shop.refetch()} />
  return <Outlet context={shop.data} />
}

export function NoShop() {
  const t = useT()
  return <Empty text={t('notFound')} />
}

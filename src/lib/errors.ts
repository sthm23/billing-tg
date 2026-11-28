import { ApiError } from './api'
import type { TFn } from './i18n'

/** Customer-facing text for an API failure. */
export function errorMessage(t: TFn, error: unknown): string {
  if (!(error instanceof ApiError)) return t('genericError')
  if (error.status === 0) return t('networkError')
  if (error.status === 401) return t('noTelegramText')
  if (error.status === 403) return t('unavailable')
  if (error.status === 404) return t('notFound')
  if (error.status === 429) return error.code === 'TOO_MANY_PENDING_REQUESTS' ? t('tooMany') : t('tooFast')
  if (error.code === 'ITEMS_UNAVAILABLE') return t('itemsGone')
  return t('genericError')
}

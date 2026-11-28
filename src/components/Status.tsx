import { useT } from '../lib/i18n'

export function Loading() {
  const t = useT()
  return (
    <div className="status" role="status">
      <div className="spinner" />
      <p>{t('loading')}</p>
    </div>
  )
}

export function Empty({ text }: { text: string }) {
  return (
    <div className="status">
      <p>{text}</p>
    </div>
  )
}

export function ErrorState({ text, onRetry }: { text: string; onRetry?: () => void }) {
  const t = useT()
  return (
    <div className="status" role="alert">
      <p>{text}</p>
      {onRetry && (
        <button className="btn" onClick={onRetry}>
          {t('retry')}
        </button>
      )}
    </div>
  )
}

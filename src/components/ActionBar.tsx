import { useEffect, useRef } from 'react'
import { webApp } from '../lib/telegram'

interface Props {
  text: string
  onClick: () => void
  disabled?: boolean
  loading?: boolean
}

/**
 * The primary action of a screen. Inside Telegram it is the native MainButton
 * (theme colours, sits above the keyboard); in a plain browser — a sticky button.
 */
export function ActionBar({ text, onClick, disabled = false, loading = false }: Props) {
  const handler = useRef(onClick)
  useEffect(() => {
    handler.current = onClick
  }, [onClick])

  useEffect(() => {
    const mb = webApp?.MainButton
    if (!mb) return
    const cb = () => handler.current()
    mb.onClick(cb)
    mb.show()
    return () => {
      mb.offClick(cb)
      mb.hide()
    }
  }, [])

  useEffect(() => {
    const mb = webApp?.MainButton
    if (!mb) return
    mb.setParams({ text, is_active: !disabled && !loading, is_visible: true })
    if (loading) mb.showProgress(false)
    else mb.hideProgress()
  }, [text, disabled, loading])

  if (webApp) return <div className="action-spacer" />
  return (
    <div className="action-bar">
      <button className="btn btn-primary" disabled={disabled || loading} onClick={onClick}>
        {text}
      </button>
    </div>
  )
}

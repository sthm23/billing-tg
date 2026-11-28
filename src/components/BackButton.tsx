import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { webApp } from '../lib/telegram'

/** Shows Telegram's native back button while mounted; a plain browser uses its own back. */
export function BackButton() {
  const navigate = useNavigate()
  useEffect(() => {
    const bb = webApp?.BackButton
    if (!bb) return
    const cb = () => void navigate(-1)
    bb.onClick(cb)
    bb.show()
    return () => {
      bb.offClick(cb)
      bb.hide()
    }
  }, [navigate])
  return null
}

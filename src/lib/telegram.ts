// Thin typed wrapper over window.Telegram.WebApp (script loaded in index.html).

interface TgButton {
  show(): void
  hide(): void
  onClick(cb: () => void): void
  offClick(cb: () => void): void
}

interface TgMainButton extends TgButton {
  setParams(params: { text?: string; is_active?: boolean; is_visible?: boolean }): void
  showProgress(leaveActive?: boolean): void
  hideProgress(): void
}

interface TgWebApp {
  initData: string
  initDataUnsafe: { user?: { id: number; language_code?: string; first_name?: string } }
  ready(): void
  expand(): void
  close(): void
  MainButton: TgMainButton
  BackButton: TgButton
  HapticFeedback?: { notificationOccurred(type: 'error' | 'success' | 'warning'): void }
}

declare global {
  interface Window {
    Telegram?: { WebApp?: TgWebApp }
  }
}

export const webApp: TgWebApp | undefined = window.Telegram?.WebApp

// Outside Telegram initData is empty. For local development put a real initData string
// (copied from a Telegram client) into VITE_DEV_INIT_DATA; the backend still verifies it.
export const initData: string = webApp?.initData || import.meta.env.VITE_DEV_INIT_DATA || ''

export type Lang = 'ru' | 'uz'

export function detectLang(): Lang {
  const code = webApp?.initDataUnsafe?.user?.language_code
  return code === 'uz' ? 'uz' : 'ru'
}

export function initTelegram(): void {
  webApp?.ready()
  webApp?.expand()
}

export function haptic(type: 'error' | 'success' | 'warning'): void {
  webApp?.HapticFeedback?.notificationOccurred(type)
}

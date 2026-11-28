import { NavLink } from 'react-router-dom'
import { useT } from '../lib/i18n'
import { useShop, useSlug } from '../lib/shop-context'

/** «Купить / Аренда» — only for a shop that has both modes; a single mode needs no choice. */
export function ModeTabs() {
  const t = useT()
  const slug = useSlug()
  const shop = useShop()
  if (!shop.salesEnabled || !shop.rentalEnabled) return null

  return (
    <div className="chips" role="tablist">
      <NavLink end to={`/${slug}`} replace className={({ isActive }) => (isActive ? 'chip active' : 'chip')}>
        {t('modeBuy')}
      </NavLink>
      <NavLink to={`/${slug}/rent`} replace className={({ isActive }) => (isActive ? 'chip active' : 'chip')}>
        {t('modeRent')}
      </NavLink>
    </div>
  )
}

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { ApiError } from './lib/api'
import { LangContext } from './lib/i18n'
import { detectLang } from './lib/telegram'
import { CartPage } from './pages/CartPage'
import { CatalogPage } from './pages/CatalogPage'
import { ProductPage } from './pages/ProductPage'
import { RentCatalogPage } from './pages/RentCatalogPage'
import { RentProductPage } from './pages/RentProductPage'
import { NoShop, ShopLayout } from './pages/ShopLayout'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      // 4xx answers (bad initData, unknown product, suspended shop) will not change on retry.
      retry: (count, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && count < 2,
    },
  },
})

export default function App() {
  return (
    <LangContext.Provider value={detectLang()}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<NoShop />} />
            <Route path="/:slug" element={<ShopLayout />}>
              <Route index element={<CatalogPage />} />
              <Route path="p/:id" element={<ProductPage />} />
              <Route path="cart" element={<CartPage />} />
              <Route path="rent" element={<RentCatalogPage />} />
              <Route path="rent/p/:id" element={<RentProductPage />} />
              <Route path="rent/cart" element={<CartPage mode="rent" />} />
            </Route>
            <Route path="*" element={<NoShop />} />
          </Routes>
        </BrowserRouter>
      </QueryClientProvider>
    </LangContext.Provider>
  )
}

import { Link, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from '@/features/auth/AuthContext'
import { LoginPage, RegisterPage } from '@/features/auth/AuthPages'
import { ProductsPage } from '@/features/products/ProductsPage'
import { CreateProductPage } from '@/features/products/CreateProductPage'
import { ProductDetailsPage } from '@/features/products/ProductDetailsPage'
import { StockPage } from '@/features/inventory/StockPage'
import { TransactionsPage } from '@/features/inventory/TransactionsPage'
import { DashboardLayout } from '@/layouts/DashboardLayout'
import { Dashboard } from '@/pages/Dashboard'

function SessionGate({ guest = false }) {
  const { user, isLoading } = useAuth()
  const location = useLocation()
  if (isLoading) return <main className="workspace-content" role="status">Opening your workspace…</main>
  if (!guest && !user) return <Navigate to="/login" replace state={{ from: location }} />
  if (guest && user) return <Navigate to={location.state?.from?.pathname || '/'} replace />
  return <Outlet />
}

function NotFound() {
  return <section className="panel overview-empty">
    <h1>Page not found</h1><p>This workspace page could not be found.</p>
    <Link to="/" className="btn btn-secondary">Back to overview</Link>
  </section>
}

export function AppRoutes() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<SessionGate guest />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>
        <Route element={<SessionGate />}>
          <Route element={<DashboardLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="products" element={<ProductsPage />} />
            <Route path="products/new" element={<CreateProductPage />} />
            <Route path="products/:id" element={<ProductDetailsPage />} />
            <Route path="stock" element={<StockPage />} />
            <Route path="transactions" element={<TransactionsPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>
      </Routes>
    </AuthProvider>
  )
}

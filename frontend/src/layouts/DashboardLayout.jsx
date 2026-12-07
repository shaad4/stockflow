import { lazy, Suspense, useEffect, useRef } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { ArrowLeftRight, Boxes, ChevronRight, LayoutDashboard, LogOut, Menu, Package, PanelsTopLeft, X } from 'lucide-react'
import { Brand } from '@/components/ui/Brand'
import { useAuth } from '@/features/auth/AuthContext'
import './layout.css'

const DeployButton = lazy(() => import('@/components/ui/DeployButton'))

const sections = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/products', label: 'Products', icon: Package },
  { to: '/stock', label: 'Stock management', icon: Boxes },
  { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
]

function Sidebar({ user, logout, close }) {
  return (
    <div className="sidebar-inner">
      <div className="sidebar-brand">
        <Link to="/" aria-label="StockFlow overview" onClick={close}><Brand /></Link>
        {close && <button className="icon-button" onClick={close} aria-label="Close navigation"><X size={17} /></button>}
      </div>
      <nav className="sidebar-nav" aria-label="Main navigation">
        {sections.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} onClick={close} className={({ isActive }) => isActive ? 'current' : ''}>
            <Icon size={18} strokeWidth={1.8} />{label}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-account">
        <span className="user-avatar" aria-hidden="true">{user.username.slice(0, 2).toUpperCase()}</span>
        <div><strong>{user.username}</strong><span>Signed in</span></div>
        <button className="signout" onClick={logout} aria-label="Log out" title="Log out"><LogOut size={16} /></button>
      </div>
    </div>
  )
}

export function DashboardLayout() {
  const { user, logout } = useAuth()
  const { pathname } = useLocation()
  const drawer = useRef(null)
  const section = sections.find(item => item.to !== '/' && (pathname === item.to || pathname.startsWith(item.to + '/')))
  const title = section?.label ?? (pathname === '/' ? 'Overview' : 'Page not found')
  const detail = pathname === '/products/new' ? 'Create product' : pathname.startsWith('/products/') ? 'Product details' : ''
  useEffect(() => {
    document.title = `${detail || title} · StockFlow`
    window.scrollTo(0, 0)
    drawer.current?.close()
  }, [pathname, detail, title])
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 801px)')
    const onChange = () => { if (desktop.matches) drawer.current?.close() }
    desktop.addEventListener('change', onChange)
    return () => desktop.removeEventListener('change', onChange)
  }, [])
  return (
    <div className="workspace">
      <a href="#workspace-content" className="skip-link">Skip to content</a>
      <aside className="workspace-sidebar"><Sidebar user={user} logout={logout} /></aside>
      <dialog className="mobile-drawer" aria-label="Workspace navigation" ref={drawer} onClick={e => {
        if (e.target === e.currentTarget) drawer.current.close()
      }}>
        <Sidebar user={user} logout={logout} close={() => drawer.current.close()} />
      </dialog>
      <div className="workspace-body">
        <header className="workspace-header">
          <button className="icon-button open-drawer" type="button" aria-label="Open navigation" onClick={() => drawer.current.showModal()}><Menu size={19} /></button>
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <PanelsTopLeft size={16} aria-hidden="true" /><Link to="/">Workspace</Link><ChevronRight size={13} />
            {detail ? <><Link to={section.to}>{title}</Link><ChevronRight size={13} /><strong aria-current="page">{detail}</strong></> : <strong aria-current="page">{title}</strong>}
          </nav>
          <div className="header-user" title={user.username}><span className="user-dot" />{user.username}</div>
          <Suspense fallback={<span className="inline-block h-10 w-32" />}>
            <DeployButton />
          </Suspense>
        </header>
        <main className="workspace-content" id="workspace-content" tabIndex="-1"><Outlet /></main>
      </div>
    </div>
  )
}

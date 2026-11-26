import React, { useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import {
  LayoutDashboard, PlusCircle, LogOut, Menu, X, ShieldCheck
} from 'lucide-react'

function NavItem({ to, icon: Icon, label, onClick }) {
  if (onClick) {
    return (
      <button
        onClick={onClick}
        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-text-muted hover:bg-bg hover:text-text transition-colors"
      >
        <Icon size={18} />
        {label}
      </button>
    )
  }
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
          isActive
            ? 'bg-accent-light text-accent-dark font-semibold'
            : 'text-text-muted hover:bg-bg hover:text-text'
        }`
      }
    >
      <Icon size={18} />
      {label}
    </NavLink>
  )
}

function Sidebar({ onClose }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/')
    onClose?.()
  }

  return (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center justify-between px-4 h-16 border-b border-border flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-accent rounded-lg flex items-center justify-center">
            <ShieldCheck size={16} className="text-white" />
          </div>
          <span className="font-bold text-base text-text tracking-tight">ReviewBot</span>
        </div>
        {onClose && (
          <button onClick={onClose} className="p-1 text-text-muted hover:text-text rounded lg:hidden">
            <X size={20} />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <NavItem to="/home" icon={LayoutDashboard} label="Dashboard" />
        <NavItem to="/review/new" icon={PlusCircle} label="New Review" />
      </nav>

      {/* User + Sign out */}
      <div className="px-3 py-4 border-t border-border flex-shrink-0">
        <div className="px-3 py-2 mb-1">
          <p className="text-xs text-text-muted font-medium truncate">{user?.email}</p>
          <p className="text-sm font-semibold text-text truncate">{user?.name}</p>
        </div>
        <NavItem icon={LogOut} label="Sign out" onClick={handleLogout} />
      </div>
    </div>
  )
}

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="flex h-screen overflow-hidden bg-bg">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-60 flex-shrink-0 bg-surface border-r border-border">
        <Sidebar />
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-black/20 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 w-60 h-full bg-surface border-r border-border">
            <Sidebar onClose={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile header */}
        <header className="lg:hidden flex items-center gap-3 px-4 h-14 bg-surface border-b border-border flex-shrink-0">
          <button
            onClick={() => setMobileOpen(true)}
            className="p-1.5 text-text-muted hover:text-text rounded-lg hover:bg-bg"
          >
            <Menu size={20} />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-accent rounded-md flex items-center justify-center">
              <ShieldCheck size={13} className="text-white" />
            </div>
            <span className="font-bold text-sm">ReviewBot</span>
          </div>
        </header>

        {/* Scrollable page content */}
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}

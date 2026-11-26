import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { signin, getMe } from '../api'
import { useAuth } from '../AuthContext'
import { ShieldCheck, Eye, EyeOff } from 'lucide-react'

function Benefit({ text }) {
  return (
    <div className="flex items-start gap-2 text-sm text-white/80">
      <ShieldCheck size={14} className="mt-0.5 text-white flex-shrink-0" />
      {text}
    </div>
  )
}

export default function SignIn() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPw, setShowPw] = useState(false)

  async function handleSubmit(evt) {
    evt.preventDefault()
    setError(''); setLoading(true)
    try {
      const { access_token } = await signin(form.email, form.password)
      localStorage.setItem('token', access_token)
      const me = await getMe()
      login(access_token, me)
      navigate('/home')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Left emerald panel */}
      <div className="hidden lg:flex flex-col justify-center w-96 flex-shrink-0 bg-accent px-10 py-16">
        <div className="flex items-center gap-2 mb-10">
          <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
            <ShieldCheck size={18} className="text-white" />
          </div>
          <span className="text-white font-bold text-lg">ReviewBot</span>
        </div>
        <h2 className="text-white text-2xl font-bold mb-3 leading-snug">
          Welcome back
        </h2>
        <p className="text-white/70 text-sm mb-8 leading-relaxed">
          Your review history and results are waiting for you.
        </p>
        <div className="space-y-3">
          <Benefit text="All past reviews saved to your account" />
          <Benefit text="Track code quality improvement over time" />
          <Benefit text="Your code is never shared or stored externally" />
        </div>
      </div>

      {/* Right: form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 bg-bg">
        <div className="w-full max-w-sm">
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-text">Sign in</h1>
            <p className="text-text-muted text-sm mt-1">Access your ReviewBot account.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-text mb-1">Email</label>
              <input
                type="email" className="input" placeholder="jane@example.com"
                value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'} className="input" placeholder="Your password"
                  value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required
                />
                <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text"
                        onClick={() => setShowPw(v => !v)}>
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {error && (
              <p className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-card px-3 py-2">{error}</p>
            )}

            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <p className="text-center text-sm text-text-muted mt-6">
            No account yet?{' '}
            <Link to="/signup" className="text-accent font-medium hover:underline">Create one</Link>
          </p>
        </div>
      </div>
    </div>
  )
}

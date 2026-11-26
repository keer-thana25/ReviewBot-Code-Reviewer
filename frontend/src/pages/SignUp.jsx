import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { signup, getMe } from '../api'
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

export default function SignUp() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm_password: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPw, setShowPw] = useState(false)
  const [showCpw, setShowCpw] = useState(false)

  function validate() {
    const e = {}
    if (!form.name.trim()) e.name = 'Name is required'
    if (!form.email.includes('@')) e.email = 'Valid email required'
    if (form.password.length < 8) e.password = 'At least 8 characters'
    if (form.password !== form.confirm_password) e.confirm_password = 'Passwords do not match'
    return e
  }

  async function handleSubmit(evt) {
    evt.preventDefault()
    const e = validate()
    if (Object.keys(e).length) { setErrors(e); return }
    setErrors({}); setServerError(''); setLoading(true)
    try {
      const { access_token } = await signup(form.name, form.email, form.password, form.confirm_password)
      localStorage.setItem('token', access_token)
      const me = await getMe()
      login(access_token, me)
      navigate('/home')
    } catch (err) {
      setServerError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function field(name, label, type, placeholder, showToggle, show, setShow) {
    return (
      <div>
        <label className="block text-sm font-medium text-text mb-1">{label}</label>
        <div className="relative">
          <input
            type={showToggle ? (show ? 'text' : 'password') : type}
            className={`input ${errors[name] ? 'input-error' : ''}`}
            placeholder={placeholder}
            value={form[name]}
            onChange={e => setForm(f => ({ ...f, [name]: e.target.value }))}
          />
          {showToggle && (
            <button
              type="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text"
              onClick={() => setShow(v => !v)}
            >
              {show ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          )}
        </div>
        {errors[name] && <p className="text-red-500 text-xs mt-1">{errors[name]}</p>}
      </div>
    )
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
          Verified code reviews in seconds
        </h2>
        <p className="text-white/70 text-sm mb-8 leading-relaxed">
          Every finding is backed by evidence — static tools confirm it, the AI explains it.
        </p>
        <div className="space-y-3">
          <Benefit text="Ruff + Bandit catch real bugs and security issues" />
          <Benefit text="Gemini AI explains each problem in plain language" />
          <Benefit text="Findings labelled Verified or AI suggestion" />
        </div>
      </div>

      {/* Right: form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 bg-bg">
        <div className="w-full max-w-sm">
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-text">Create your account</h1>
            <p className="text-text-muted text-sm mt-1">Start reviewing code in minutes.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {field('name', 'Full name', 'text', 'Jane Smith')}
            {field('email', 'Email', 'email', 'jane@example.com')}
            {field('password', 'Password', 'password', 'At least 8 characters', true, showPw, setShowPw)}
            {field('confirm_password', 'Confirm password', 'password', '', true, showCpw, setShowCpw)}

            {serverError && (
              <p className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-card px-3 py-2">
                {serverError}
              </p>
            )}

            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          <p className="text-center text-sm text-text-muted mt-6">
            Already have an account?{' '}
            <Link to="/signin" className="text-accent font-medium hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}

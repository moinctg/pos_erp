'use client'
import Image from 'next/image'
import { useState } from 'react'
import { authAPI } from '@/lib/api'
import { toast } from 'sonner'
import { jwtDecode } from 'jwt-decode'
import { User, Lock, LogIn, ShieldCheck, Receipt, ScanBarcode, BarChart3, Package } from 'lucide-react'

export default function LoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [totpCode, setTotpCode] = useState('')
  const [mfaRequired, setMfaRequired] = useState(false)
  const [loading, setLoading] = useState(false)
  const [redirecting, setRedirecting] = useState(false)

  const goDashboard = () => {
    setRedirecting(true)
    window.location.href = '/dashboard'
  }

  const storeAuth = (accessToken: string, refreshToken: string) => {
    localStorage.setItem('access_token', accessToken)
    localStorage.setItem('refresh_token', refreshToken)
    try {
      const decoded: any = jwtDecode(accessToken)
      localStorage.setItem('user_role', decoded.role || '')
      localStorage.setItem('user_id', decoded.sub || '')
    } catch {
      // ignore decode errors
    }
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await authAPI.login(username, password)
      if (res.data.mfa_required) {
        setMfaRequired(true)
        setLoading(false)
        return
      }
      storeAuth(res.data.access_token, res.data.refresh_token)
      toast.success('Login successful')
      goDashboard()
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Login failed')
    } finally {
      if (!redirecting) setLoading(false)
    }
  }

  const handleMFA = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await authAPI.loginMFA(username, password, totpCode)
      storeAuth(res.data.access_token, res.data.refresh_token)
      toast.success('Login successful')
      goDashboard()
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'MFA verification failed')
    } finally {
      if (!redirecting) setLoading(false)
    }
  }

  if (mfaRequired) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-indigo-600 flex items-center justify-center">
              <ShieldCheck className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">Two-Factor Authentication</h1>
            <p className="text-slate-500 mt-2">Enter the 6-digit code from your authenticator app</p>
          </div>
          <form onSubmit={handleMFA} className="bg-white border border-slate-200 rounded-2xl p-8 space-y-5 shadow-sm">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">TOTP Code</label>
              <input
                type="text"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                className="w-full px-4 py-3 text-center text-2xl tracking-[0.3em] rounded-xl bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                placeholder="000000"
                maxLength={6}
                required
              />
            </div>
            <button type="submit" disabled={loading}
              className="w-full py-3 rounded-xl bg-indigo-600 text-white font-semibold transition hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed">
              {redirecting ? 'Redirecting...' : loading ? 'Verifying...' : 'Verify Code'}
            </button>
            <button type="button" onClick={() => setMfaRequired(false)}
              className="w-full py-2.5 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition text-sm">
              Back to login
            </button>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex bg-white">
      {/* Brand panel (flat) */}
      <div className="hidden lg:flex lg:w-[46%] flex-col justify-between bg-indigo-600 text-white px-16 py-14">
        <div>
          <div className="flex items-center gap-3.5 mb-12">
            
              <Image src="/logo.png" alt="POS ERP Logo" width={200} height={150} className="rounded-full" />
            
            <span className="text-2xl font-bold tracking-tight">Barakah Cloud ERP Managemnt </span>
          </div>

          <h1 className="text-[3.2rem] font-bold leading-[1.1] mb-5">
            Retail management,<br />
            <span className="text-indigo-200">simplified.</span>
          </h1>
          <p className="text-indigo-100 text-lg max-w-sm leading-relaxed">
            Run your retail store from one place — point of sale, inventory, and
            reporting built for shops and cooperatives.
          </p>

          <div className="mt-12 flex gap-3">
            {[
              { t: 'Point of Sale', d: 'Fast checkout', Icon: Receipt },
              { t: 'Inventory', d: 'Stock control', Icon: Package },
              { t: 'Reports', d: 'Live insights', Icon: BarChart3 },
            ].map((c) => (
              <div key={c.t} className="flex-1 rounded-2xl bg-white/10 border border-white/10 p-4 transition-colors hover:bg-white/15">
                <c.Icon className="w-5 h-5 text-white mb-3" />
                <p className="font-semibold text-sm">{c.t}</p>
                <p className="text-xs text-indigo-100 mt-0.5">{c.d}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 text-sm text-indigo-100">
          <ScanBarcode className="w-4 h-4" />
          <span>Cooperative &amp; Retail Management System · © 2026 POS ERP</span>
        </div>
      </div>

      {/* Form panel (flat) */}
      <div className="flex-1 flex items-center justify-center p-6 bg-slate-50">
        <div className="w-full max-w-[420px]">
          {/* Mobile logo */}
          <div className="lg:hidden flex flex-col items-center mb-8">
            <div className="w-14 h-14 rounded-2xl bg-indigo-600 flex items-center justify-center mb-4">
              <Receipt className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">POS ERP</h1>
            <p className="text-slate-500 text-sm mt-1">Cooperative &amp; Retail Management System</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
            <div className="hidden lg:block mb-7">
              <h2 className="text-xl font-bold text-slate-900">Welcome back</h2>
              <p className="text-slate-500 text-sm mt-1">Sign in to your dashboard</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Username</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                    placeholder="Enter username"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                    placeholder="Enter password"
                    required
                  />
                </div>
              </div>

              <button type="submit" disabled={loading}
                className="w-full py-3 rounded-xl bg-indigo-600 text-white font-semibold transition hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2">
                <LogIn className="w-4 h-4" />
                {redirecting ? 'Redirecting...' : loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}

'use client'
import Image from 'next/image'
import { useState, useEffect } from 'react'
import { authAPI } from '@/lib/api'
import { toast } from 'sonner'
import { jwtDecode } from 'jwt-decode'
import { 
  User, Lock, LogIn, ShieldCheck, Receipt, ScanBarcode, 
  BarChart3, Package, Eye, EyeOff, Loader2, CheckCircle2,
  Store, Shield, Zap
} from 'lucide-react'

export default function LoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [totpCode, setTotpCode] = useState('')
  const [mfaRequired, setMfaRequired] = useState(false)
  const [loading, setLoading] = useState(false)
  const [redirecting, setRedirecting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [shakeError, setShakeError] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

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

  const triggerShake = () => {
    setShakeError(true)
    setTimeout(() => setShakeError(false), 600)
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
      toast.success('Login successful! Redirecting...')
      goDashboard()
    } catch (err: any) {
      triggerShake()
      toast.error(err.response?.data?.detail || 'Login failed. Please check your credentials.')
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
      toast.success('Login successful! Redirecting...')
      goDashboard()
    } catch (err: any) {
      triggerShake()
      toast.error(err.response?.data?.detail || 'MFA verification failed')
    } finally {
      if (!redirecting) setLoading(false)
    }
  }

  if (mfaRequired) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 via-white to-emerald-50 p-4">
        <div className={`w-full max-w-md ${shakeError ? 'animate-shake' : ''}`}>
          <div className="text-center mb-8">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-green-600 to-emerald-700 flex items-center justify-center shadow-lg shadow-green-200">
              <ShieldCheck className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Two-Factor Authentication</h1>
            <p className="text-gray-500 mt-2">Enter the 6-digit code from your authenticator app</p>
          </div>
          <form onSubmit={handleMFA} className="bg-white/80 backdrop-blur-sm border border-gray-200 rounded-2xl p-8 space-y-5 shadow-xl shadow-green-100/50">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">TOTP Code</label>
              <input
                type="text"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                className="w-full px-4 py-3.5 text-center text-2xl tracking-[0.3em] rounded-xl bg-white border border-gray-300 text-gray-900 placeholder:text-gray-400 outline-none transition-all duration-200 focus:border-green-500 focus:ring-2 focus:ring-green-500/20"
                placeholder="000000"
                maxLength={6}
                required
              />
            </div>
            <button 
              type="submit" 
              disabled={loading || totpCode.length < 6}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-green-600 to-emerald-600 text-white font-semibold transition-all duration-200 hover:from-green-700 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-green-200 hover:shadow-xl hover:shadow-green-300"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <ShieldCheck className="w-5 h-5" />
                  Verify Code
                </>
              )}
            </button>
            <button 
              type="button" 
              onClick={() => { setMfaRequired(false); setTotpCode(''); }}
              className="w-full py-2.5 rounded-xl text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-all duration-200 text-sm"
            >
              ← Back to login
            </button>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex bg-white">
      {/* Brand panel */}
      <div className="hidden lg:flex lg:w-[46%] flex-col justify-between bg-gradient-to-br from-green-600 via-green-700 to-emerald-800 text-white px-16 py-14 relative overflow-hidden">
        {/* Decorative background elements */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-10 w-72 h-72 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-emerald-300 rounded-full blur-3xl" />
        </div>
        
        <div className="relative z-10">
          {/* Logo & Brand */}
          <div className="flex items-center gap-4 mb-14">
            <div className="relative">
              <Image 
                src="/logo.png" 
                alt="POS ERP Logo" 
                width={220} 
                height={175} 
                className="rounded-2xl shadow-lg shadow-black/20"
                priority
              />
              <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-400 rounded-full border-2 border-white flex items-center justify-center">
                <CheckCircle2 className="w-3 h-3 text-white" />
              </div>
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight block">Barakah Cloud ERP</span>
              <span className="text-green-200 text-sm">Management System</span>
            </div>
          </div>

          {/* Hero Content */}
          <h1 className="text-[3.2rem] font-bold leading-[1.1] mb-5">
            Retail management,<br />
            <span className="text-emerald-200">simplified.</span>
          </h1>
          <p className="text-green-100 text-lg max-w-sm leading-relaxed">
            Run your retail store from one place — point of sale, inventory, and
            reporting built for shops and cooperatives.
          </p>

          {/* Feature Cards */}
          <div className="mt-12 flex gap-3">
            {[
              { t: 'Point of Sale', d: 'Fast checkout', Icon: Receipt, color: 'from-green-500/20 to-emerald-500/20' },
              { t: 'Inventory', d: 'Stock control', Icon: Package, color: 'from-green-500/20 to-teal-500/20' },
              { t: 'Reports', d: 'Live insights', Icon: BarChart3, color: 'from-green-500/20 to-cyan-500/20' },
            ].map((c, i) => (
              <div 
                key={c.t} 
                className={`flex-1 rounded-2xl bg-gradient-to-br ${c.color} border border-white/10 p-4 transition-all duration-300 hover:bg-white/15 hover:scale-105 hover:shadow-lg cursor-default`}
                style={{ animationDelay: `${i * 100}ms` }}
              >
                <c.Icon className="w-5 h-5 text-white mb-3" />
                <p className="font-semibold text-sm">{c.t}</p>
                <p className="text-xs text-green-100 mt-0.5">{c.d}</p>
              </div>
            ))}
          </div>

          {/* Stats */}
          <div className="mt-12 flex gap-8">
            {[
              { icon: Store, label: 'Active Stores', value: '500+' },
              { icon: Shield, label: 'Secure System', value: '256-bit' },
              { icon: Zap, label: 'Uptime', value: '99.9%' },
            ].map((s) => (
              <div key={s.label} className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
                  <s.icon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="font-bold text-lg">{s.value}</p>
                  <p className="text-xs text-green-100">{s.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center gap-2 text-sm text-green-200 relative z-10">
          <ScanBarcode className="w-4 h-4" />
          <span>Cooperative &amp; Retail Management System · © 2026</span>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex-1 flex items-center justify-center p-6 bg-gradient-to-br from-gray-50 to-green-50/30">
        <div className={`w-full max-w-[420px] ${shakeError ? 'animate-shake' : ''}`}>
          {/* Mobile logo */}
          <div className="lg:hidden flex flex-col items-center mb-8">
            <Image 
              src="/logo.png" 
              alt="POS ERP Logo" 
              width={72} 
              height={72} 
              className="rounded-2xl shadow-lg shadow-green-200 mb-4"
              priority
            />
            <h1 className="text-2xl font-bold text-gray-900">Barakah Cloud ERP</h1>
            <p className="text-gray-500 text-sm mt-1">Cooperative &amp; Retail Management System</p>
          </div>

          {/* Login Card */}
          <div className="bg-white/80 backdrop-blur-sm border border-gray-200 rounded-2xl p-8 shadow-xl shadow-green-100/30">
            <div className="hidden lg:block mb-7">
              <div className="flex items-center gap-2 mb-1">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <h2 className="text-xl font-bold text-gray-900">Welcome back</h2>
              </div>
              <p className="text-gray-500 text-sm mt-1">Sign in to your dashboard</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">
              {/* Username */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Username</label>
                <div className="relative group">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-green-500 transition-colors" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-white border border-gray-300 text-gray-900 placeholder:text-gray-400 outline-none transition-all duration-200 focus:border-green-500 focus:ring-2 focus:ring-green-500/20 focus:shadow-sm"
                    placeholder="Enter username"
                    autoComplete="username"
                    required
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
                <div className="relative group">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-green-500 transition-colors" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-12 py-3 rounded-xl bg-white border border-gray-300 text-gray-900 placeholder:text-gray-400 outline-none transition-all duration-200 focus:border-green-500 focus:ring-2 focus:ring-green-500/20 focus:shadow-sm"
                    placeholder="Enter password"
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors p-0.5"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Remember me & Forgot */}
              <div className="flex items-center justify-between text-sm">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input 
                    type="checkbox" 
                    className="w-4 h-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
                  />
                  <span className="text-gray-600">Remember me</span>
                </label>
                <button 
                  type="button" 
                  className="text-green-600 hover:text-green-700 font-medium transition-colors"
                >
                  Forgot password?
                </button>
              </div>

              {/* Submit */}
              <button 
                type="submit" 
                disabled={loading || redirecting}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-green-600 to-emerald-600 text-white font-semibold transition-all duration-200 hover:from-green-700 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-green-200 hover:shadow-xl hover:shadow-green-300 active:scale-[0.98]"
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : redirecting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Redirecting...
                  </>
                ) : (
                  <>
                    <LogIn className="w-5 h-5" />
                    Sign In
                  </>
                )}
              </button>
            </form>

            {/* Demo credentials hint */}
            <div className="mt-6 pt-5 border-t border-gray-100">
              <p className="text-xs text-gray-400 text-center mb-3">Demo Credentials</p>
              <div className="bg-gray-50 rounded-xl p-3 space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Username:</span>
                  <code className="font-mono text-gray-700 bg-white px-2 py-0.5 rounded border border-gray-200">admin</code>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Password:</span>
                  <code className="font-mono text-gray-700 bg-white px-2 py-0.5 rounded border border-gray-200">Admin@123</code>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

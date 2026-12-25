import { useEffect, useState } from 'react'
import { apiRequest, ApiError, getLastPhone, PHONE_REGEX } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { PageShell } from '../components/PageShell'

type Mode = 'login' | 'register' | 'reset'

interface Props {
  base: string
  onBack: () => void
  onOpenTools: () => void
  onNavigate: (key: string) => void
  onDone: () => void
}

export function AuthPage({ base, onBack, onOpenTools, onNavigate, onDone }: Props) {
  const { login, register } = useAuth()
  const [mode, setMode] = useState<Mode>('login')
  const [phone, setPhone] = useState(getLastPhone)
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [sending, setSending] = useState(false)
  const [countdown, setCountdown] = useState(0)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (countdown <= 0) return
    const t = window.setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => window.clearTimeout(t)
  }, [countdown])

  const scene = mode === 'register' ? 'REGISTER' : 'RESET_PASSWORD'

  const sendCode = async () => {
    setError('')
    setNotice('')
    if (!PHONE_REGEX.test(phone.trim())) {
      setError('请输入 11 位大陆手机号（1 开头）')
      return
    }
    setSending(true)
    try {
      const res = await apiRequest<{ resendIntervalSec: number }>('/v1/auth/sms-code', {
        method: 'POST',
        body: { phone: phone.trim(), scene },
        auth: false,
      })
      setCountdown(res.resendIntervalSec || 60)
      setNotice('验证码已发送，请注意查收短信（5 分钟内有效）')
    } catch (err) {
      if (err instanceof ApiError && err.retryAfterSec) setCountdown(err.retryAfterSec)
      setError(err instanceof Error ? err.message : '验证码发送失败')
    } finally {
      setSending(false)
    }
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setNotice('')
    const p = phone.trim()
    if (!PHONE_REGEX.test(p)) {
      setError('请输入 11 位大陆手机号（1 开头）')
      return
    }
    if (mode === 'login' && !password) {
      setError('请输入密码')
      return
    }
    if (mode !== 'login' && !/^\d{6}$/.test(code.trim())) {
      setError('请输入 6 位短信验证码')
      return
    }
    if (mode !== 'login' && (password.length < 8 || password.length > 72)) {
      setError('密码长度须为 8–72 位')
      return
    }
    setBusy(true)
    try {
      if (mode === 'login') {
        await login(p, password)
        onDone()
      } else if (mode === 'register') {
        await register(p, code.trim(), password)
        onDone()
      } else {
        await apiRequest('/v1/auth/reset-password', {
          method: 'POST',
          body: { phone: p, code: code.trim(), password },
          auth: false,
        })
        setMode('login')
        setCode('')
        setPassword('')
        setNotice('密码已重置，请使用新密码登录')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '操作失败，请稍后重试')
    } finally {
      setBusy(false)
    }
  }

  return (
    <PageShell
      base={base}
      title="账号中心"
      subtitle="手机号注册登录，解锁网址投稿与学习权益"
      activeKey="login"
      crumb="登录 / 注册"
      onBack={onBack}
      onOpenTools={onOpenTools}
      onNavigate={onNavigate}
    >
      <div className="yd-auth-wrap">
        <div className="yd-panel yd-auth-card">
          <div className="yd-auth-tabs" role="tablist">
            {([['login', '密码登录'], ['register', '短信注册'], ['reset', '找回密码']] as [Mode, string][]).map(([k, label]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={mode === k}
                className={`yd-auth-tab${mode === k ? ' is-active' : ''}`}
                onClick={() => { setMode(k); setError(''); setNotice(''); setCode('') }}
              >
                {label}
              </button>
            ))}
          </div>

          {error && <div className="yd-alert yd-alert--error" role="alert">{error}</div>}
          {notice && <div className="yd-alert yd-alert--ok">{notice}</div>}

          <form className="yd-form" onSubmit={submit}>
            <label className="yd-field">
              <span>手机号码</span>
              <input
                className="yd-input"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                maxLength={11}
                placeholder="请输入 11 位手机号"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
              />
            </label>

            {mode !== 'login' && (
              <label className="yd-field">
                <span>短信验证码</span>
                <div className="yd-code-row">
                  <input
                    className="yd-input"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="6 位验证码"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  />
                  <button
                    type="button"
                    className="yd-btn yd-btn--soft yd-code-btn"
                    disabled={sending || countdown > 0}
                    onClick={sendCode}
                  >
                    {countdown > 0 ? `${countdown}s 后重发` : sending ? '发送中…' : '获取验证码'}
                  </button>
                </div>
              </label>
            )}

            <label className="yd-field">
              <span>{mode === 'login' ? '登录密码' : mode === 'register' ? '设置密码（8–72 位）' : '新密码（8–72 位）'}</span>
              <input
                className="yd-input"
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                placeholder="请输入密码"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>

            <button type="submit" className="yd-btn yd-btn--solid yd-submit-btn" disabled={busy}>
              {busy ? '处理中…' : mode === 'login' ? '登录' : mode === 'register' ? '注册并登录' : '重置密码'}
            </button>
          </form>
          <p className="yd-muted yd-auth-tip">连续输错、频率限制与账号安全由平台统一保护；手机号仅用于账号登录与找回。</p>
        </div>
      </div>
    </PageShell>
  )
}

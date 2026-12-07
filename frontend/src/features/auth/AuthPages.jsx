import { useId, useState } from 'react'
import { ArrowRight, AtSign, Boxes, CircleAlert, Eye, EyeOff, LoaderCircle, LockKeyhole, UserRound } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Brand } from '@/components/ui/Brand'
import { getErrorMessage, getFieldErrors } from '../../lib/errors'
import { registerUser } from './api'
import { useAuth } from './AuthContext'
import './auth.css'

function AuthField({ label, error, hint, type = 'text', ...props }) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  const password = type === 'password'
  const Icon = password ? LockKeyhole : type === 'email' ? AtSign : UserRound
  const description = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ')
  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <div className={`auth-input-wrap${error ? ' has-error' : ''}`}>
        <Icon size={16} className="auth-field-icon" aria-hidden="true" />
        <input {...props} id={id} type={visible ? 'text' : type} aria-invalid={Boolean(error)}
          aria-describedby={description || undefined} />
        {password && (
          <button type="button" className="auth-eye" aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
            aria-pressed={visible} onClick={() => setVisible(!visible)}>
            {visible ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        )}
      </div>
      {hint && <small id={`${id}-hint`}>{hint}</small>}
      {error && <p className="auth-error" id={`${id}-error`}><CircleAlert size={13} aria-hidden="true" />{error.message}</p>}
    </div>
  )
}

function WorkspacePanel() {
  return (
    <aside className="auth-panel" aria-label="StockFlow inventory workspace">
      <div className="auth-art" aria-hidden="true">
        <div className="auth-carton carton-far"><i /><b /><span /></div>
        <div className="auth-carton carton-left"><i /><b /><span /></div>
        <div className="auth-carton carton-front"><i /><b /><span /></div>
      </div>
      <div className="auth-panel-caption">
        <Boxes size={23} strokeWidth={1.6} />
        <h2>Inventory workspace</h2>
        <p>Manage your products, stock levels, and movements in one place.</p>
      </div>
    </aside>
  )
}

function AuthPage({ creating = false }) {
  const { login } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const { register, handleSubmit, getValues, setError, formState: { errors, isSubmitting } } = useForm({
    defaultValues: { username: '', email: '', password: '', confirm_password: '' },
  })

  const submit = async ({ username, password, email, confirm_password }) => {
    try {
      if (creating) {
        await registerUser({ username, password, email, confirm_password })
        toast.success('Account created. Sign in to continue.')
        navigate('/login', { replace: true, state: { from: location.state?.from } })
      } else {
        await login(username, password)
        const from = location.state?.from
        const target = typeof from === 'string' ? from : from && `${from.pathname}${from.search || ''}${from.hash || ''}`
        navigate(target?.startsWith('/') && !target.startsWith('//') ? target : '/', { replace: true })
      }
    } catch (error) {
      const fields = getFieldErrors(error)
      let assigned = false
      for (const name of ['username', 'email', 'password', 'confirm_password']) {
        if (fields[name]) {
          setError(name, { type: 'server', message: fields[name] }, { shouldFocus: !assigned })
          assigned = true
        }
      }
      if (!assigned || fields.non_field_errors) setError('root.server', { message: getErrorMessage(error) })
    }
  }

  return (
    <main className="auth-screen">
      <section className="auth-main">
        <Brand />
        <div className="auth-form-area">
          <h1>{creating ? 'Create your account' : 'Welcome back'}</h1>
          <p>{creating ? 'Get started with your StockFlow workspace.' : 'Sign in to your StockFlow workspace.'}</p>
          <form noValidate onSubmit={handleSubmit(submit)} key={creating ? 'register' : 'login'}>
            <AuthField label="Username" autoComplete="username" placeholder="Your username" maxLength={150}
              {...register('username', { setValueAs: value => value.trim(), required: 'Enter your username.' })}
              error={errors.username} />
            {creating && <AuthField label="Email address" type="email" placeholder="you@company.com" autoComplete="email" maxLength={254}
              {...register('email', { setValueAs: value => value.trim(), required: 'Enter your email address.',
                pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address.' } })}
              error={errors.email} />}
            <AuthField label="Password" type="password" placeholder={creating ? 'Create a password' : 'Your password'}
              autoComplete={creating ? 'new-password' : 'current-password'} error={errors.password}
              hint={creating ? 'Use at least 8 characters. Avoid common, personal, or all-numeric passwords.' : undefined}
              {...register('password', { required: 'Enter your password.', minLength: creating ? { value: 8, message: 'Use at least 8 characters.' } : undefined })} />
            {creating && <AuthField label="Confirm password" type="password" autoComplete="new-password" placeholder="Repeat your password"
              {...register('confirm_password', { required: 'Confirm your password.', validate: value => value === getValues('password') || 'Passwords do not match.' })}
              error={errors.confirm_password} />}
            {errors.root?.server && <p role="alert" className="auth-form-error">{errors.root.server.message}</p>}
            <button type="submit" disabled={isSubmitting} aria-busy={isSubmitting} className="auth-submit">
              {isSubmitting && <LoaderCircle size={16} className="auth-spinner" />}
              {creating ? (isSubmitting ? 'Creating account…' : 'Create account') : (isSubmitting ? 'Signing in…' : 'Sign in')}
              {!isSubmitting && <ArrowRight size={16} />}
            </button>
          </form>
          <p className="auth-switch">{creating ? 'Already have an account?' : 'New to StockFlow?'}{' '}
            <Link to={creating ? '/login' : '/register'} state={{ from: location.state?.from }}>
              {creating ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
        </div>
      </section>
      <WorkspacePanel />
    </main>
  )
}

export const LoginPage = () => <AuthPage />
export const RegisterPage = () => <AuthPage creating />

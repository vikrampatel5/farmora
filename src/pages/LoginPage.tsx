import { zodResolver } from '@hookform/resolvers/zod';
import { clsx } from 'clsx';
import { useState } from 'react';
import { useForm, type FieldValues, type Path, type UseFormSetError } from 'react-hook-form';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import { authApi } from '@/api/endpoints';
import { isDemo } from '@/api/client';
import { ApiError, errorMessage } from '@/api/errors';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Notice';
import { Seo } from '@/components/ui/Seo';
import { useToast } from '@/components/ui/Toast';
import { useLogin, useRegister, useSession } from '@/features/auth/hooks';
import {
  emailSchema,
  loginSchema,
  registerSchema,
  type LoginValues,
  type RegisterValues,
} from '@/lib/validation';
import { z } from 'zod';

type Mode = 'login' | 'register' | 'forgot';

function applyServerErrors<T extends FieldValues>(
  err: unknown,
  setError: UseFormSetError<T>,
  fallbackField: Path<T>,
) {
  if (ApiError.is(err) && Object.keys(err.fieldErrors).length) {
    for (const [k, v] of Object.entries(err.fieldErrors)) setError(k as Path<T>, { message: v });
  } else {
    setError(fallbackField, { message: errorMessage(err) });
  }
}

/** Only allow redirects to in-app paths, never to other sites. */
function safeNext(next: string | null) {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/account';
}

function LoginForm({ next }: { next: string }) {
  const login = useLogin();
  const navigate = useNavigate();
  const toast = useToast();
  const { register, handleSubmit, setError, formState } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={handleSubmit((v) =>
        login.mutateAsync(v).then(
          (s) => {
            toast(`Welcome back, ${s.user.name.split(' ')[0]}`);
            navigate(next, { replace: true });
          },
          (err) => applyServerErrors(err, setError, 'password'),
        ),
      )}
    >
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        required
        {...register('email')}
        error={formState.errors.email?.message}
      />
      <TextField
        label="Password"
        type="password"
        autoComplete="current-password"
        required
        {...register('password')}
        error={formState.errors.password?.message}
      />
      <Button type="submit" size="lg" className="w-full" loading={formState.isSubmitting}>
        Sign in
      </Button>
    </form>
  );
}

function RegisterForm({ next }: { next: string }) {
  const reg = useRegister();
  const navigate = useNavigate();
  const toast = useToast();
  const { register, handleSubmit, setError, formState } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
  });
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={handleSubmit((v) =>
        reg.mutateAsync(v).then(
          (s) => {
            toast(`Welcome to FARMORA, ${s.user.name.split(' ')[0]}!`);
            navigate(next, { replace: true });
          },
          (err) => applyServerErrors(err, setError, 'email'),
        ),
      )}
    >
      <TextField
        label="Your name"
        autoComplete="name"
        required
        {...register('name')}
        error={formState.errors.name?.message}
      />
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        required
        {...register('email')}
        error={formState.errors.email?.message}
      />
      <TextField
        label="Create a password"
        type="password"
        autoComplete="new-password"
        required
        hint="At least 8 characters, with a letter and a number."
        {...register('password')}
        error={formState.errors.password?.message}
      />
      <Button type="submit" size="lg" className="w-full" loading={formState.isSubmitting}>
        Create account
      </Button>
      <p className="text-xs text-muted">
        By creating an account you agree to the draft terms of use and privacy notice.
      </p>
    </form>
  );
}

function ForgotForm() {
  const [done, setDone] = useState<string | null>(null);
  const { register, handleSubmit, setError, formState } = useForm<{ email: string }>({
    resolver: zodResolver(z.object({ email: emailSchema })),
  });
  if (done) return <Notice tone="success">{done}</Notice>;
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={handleSubmit((v) =>
        authApi.requestPasswordReset(v.email).then(
          (r) => setDone(r.message),
          (err) => applyServerErrors(err, setError, 'email'),
        ),
      )}
    >
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        required
        {...register('email')}
        error={formState.errors.email?.message}
      />
      <Button type="submit" size="lg" className="w-full" loading={formState.isSubmitting}>
        Send reset link
      </Button>
    </form>
  );
}

export default function LoginPage({ initialMode = 'login' }: { initialMode?: Mode }) {
  const [params] = useSearchParams();
  const [mode, setMode] = useState<Mode>(initialMode);
  const { data: session } = useSession();
  const next = safeNext(params.get('next'));
  if (session?.user) return <Navigate to={next} replace />;

  const tab = (m: Mode, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === m}
      onClick={() => setMode(m)}
      className={clsx(
        'flex-1 rounded-full py-2.5 text-sm font-semibold transition',
        mode === m ? 'bg-forest text-white' : 'text-[#4e5f52] hover:text-forest',
      )}
    >
      {label}
    </button>
  );

  return (
    <div className="container-page grid gap-10 py-10 md:py-16 lg:grid-cols-[1fr_1fr] lg:items-center">
      <Seo title={mode === 'register' ? 'Create your account' : 'Sign in'} noindex />
      <div className="hidden lg:block">
        <span className="eyebrow">Welcome to FARMORA</span>
        <p className="display mt-4 text-5xl leading-[1.05]">Your farm-fresh account.</p>
        <ul className="mt-8 space-y-4 text-lg text-[#4e5f52]">
          {[
            'Track orders from packing to your door',
            'Save addresses and shopping lists',
            'Manage your Daily Basket: pause, skip or edit',
            'Earn reward points on every order',
          ].map((t) => (
            <li key={t} className="flex gap-3">
              <span className="mt-1.5 size-2 shrink-0 rounded-full bg-gold" />
              {t}
            </li>
          ))}
        </ul>
      </div>
      <div className="mx-auto w-full max-w-md rounded-3xl border border-line bg-white p-6 shadow-card sm:p-8">
        <h1 className="display text-3xl">
          {mode === 'register'
            ? 'Create your account'
            : mode === 'forgot'
              ? 'Reset your password'
              : 'Sign in to FARMORA'}
        </h1>
        {mode !== 'forgot' ? (
          <div role="tablist" aria-label="Account" className="mt-5 flex gap-1 rounded-full bg-cream p-1">
            {tab('login', 'Sign in')}
            {tab('register', 'Create account')}
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted">We'll email you a link to choose a new one.</p>
        )}
        {isDemo() && (
          <Notice tone="warn" className="mt-5">
            Preview mode: accounts are stored only in this browser and passwords are never saved. Please don't
            reuse a real password.
          </Notice>
        )}
        <div className="mt-5" role="tabpanel">
          {mode === 'login' ? (
            <LoginForm next={next} />
          ) : mode === 'register' ? (
            <RegisterForm next={next} />
          ) : (
            <ForgotForm />
          )}
        </div>
        <div className="mt-5 text-center text-sm">
          {mode === 'login' ? (
            <button
              type="button"
              onClick={() => setMode('forgot')}
              className="font-semibold text-forest underline-offset-4 hover:underline"
            >
              Forgot your password?
            </button>
          ) : mode === 'forgot' ? (
            <button
              type="button"
              onClick={() => setMode('login')}
              className="font-semibold text-forest underline-offset-4 hover:underline"
            >
              Back to sign in
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '../design-system/Button';
import { Alert } from '../design-system/Feedback';
import { Input } from '../design-system/Input';
import { useAuth } from '../features/auth/useAuth';
import { ApiClientError } from '../lib/apiClient';

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginValues = z.infer<typeof loginSchema>;

const DEMO_ADMIN_EMAIL = import.meta.env.VITE_DEMO_ADMIN_EMAIL ?? 'admin@venuro.local';
const DEMO_ADMIN_PASSWORD = import.meta.env.VITE_DEMO_ADMIN_PASSWORD ?? 'VenuroAdmin123!';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState<string | null>(null);

  const from = (location.state as { from?: string } | null)?.from ?? '/';

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginValues) => {
    setServerError(null);
    try {
      await login(values);
      navigate(from, { replace: true });
    } catch (err) {
      setServerError(err instanceof ApiClientError ? err.message : 'Unable to sign in right now.');
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
          Welcome Back
        </p>
        <h1 className="mt-1 font-display text-4xl text-[var(--text-primary)]">Sign in to Venuro</h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Access your tickets, booking references, and box-office checkout.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
          {serverError && <Alert tone="error">{serverError}</Alert>}

          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            error={errors.email?.message}
            {...register('email')}
          />

          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            error={errors.password?.message}
            {...register('password')}
          />

          <Button type="submit" className="w-full" size="lg" isLoading={isSubmitting}>
            Sign in
          </Button>
        </form>

        <div className="mt-6 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-xs">
          <p className="font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Demo Organizer Credentials (For Testing)
          </p>
          <div className="mt-2 space-y-1 font-mono-tabular text-[var(--text-primary)]">
            <p>
              Email: <span className="font-semibold">{DEMO_ADMIN_EMAIL}</span>
            </p>
            <p>
              Password: <span className="font-semibold">{DEMO_ADMIN_PASSWORD}</span>
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            className="mt-3 w-full"
            onClick={() => {
              setValue('email', DEMO_ADMIN_EMAIL, { shouldValidate: true });
              setValue('password', DEMO_ADMIN_PASSWORD, { shouldValidate: true });
            }}
          >
            Fill Organizer Credentials
          </Button>
        </div>

        <p className="mt-6 border-t border-[var(--border-subtle)] pt-4 text-center text-xs text-[var(--text-secondary)]">
          New to Venuro?{' '}
          <Link to="/register" className="font-semibold text-[var(--accent)] underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

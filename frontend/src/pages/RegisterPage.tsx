import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '../design-system/Button';
import { Alert } from '../design-system/Feedback';
import { Input } from '../design-system/Input';
import { useAuth } from '../features/auth/useAuth';
import { ApiClientError } from '../lib/apiClient';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

type RegisterValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values: RegisterValues) => {
    setServerError(null);
    try {
      await registerUser(values);
      navigate('/', { replace: true });
    } catch (err) {
      setServerError(
        err instanceof ApiClientError ? err.message : 'Unable to create account right now.',
      );
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
          Box Office Pass
        </p>
        <h1 className="mt-1 font-display text-4xl text-[var(--text-primary)]">Create account</h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Register once to reserve seats and manage upcoming bookings.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
          {serverError && <Alert tone="error">{serverError}</Alert>}

          <Input
            label="Full name"
            autoComplete="name"
            placeholder="Alex Rivera"
            error={errors.name?.message}
            {...register('name')}
          />

          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="alex@example.com"
            error={errors.email?.message}
            {...register('email')}
          />

          <Input
            label="Password"
            type="password"
            autoComplete="new-password"
            hint="Minimum 8 characters"
            placeholder="••••••••"
            error={errors.password?.message}
            {...register('password')}
          />

          <Button type="submit" className="w-full" size="lg" isLoading={isSubmitting}>
            Create account
          </Button>
        </form>

        <p className="mt-6 border-t border-[var(--border-subtle)] pt-4 text-center text-xs text-[var(--text-secondary)]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[var(--accent)] underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

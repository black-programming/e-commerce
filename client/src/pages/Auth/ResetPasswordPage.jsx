import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { EyeIcon, EyeOffIcon } from '../../assets/icons/Icons';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { AuthLayout } from '../../layouts/AuthLayout';
import * as authService from '../../services/authService';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token.trim()) {
      setError('Reset token is missing.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await authService.resetPassword({
        token: token.trim(),
        password,
        confirmPassword: confirm,
      });
      setDone(true);
    } catch (err) {
      setError(err.message || 'Unable to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Set new password</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Choose a strong password for your Aurelia account.
        </p>
      </div>

      {done ? (
        <div className="space-y-4">
          <div className="rounded-[var(--radius-md)] border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
            Password updated successfully. You can now sign in with your new credentials.
          </div>
          <Link to="/login" className="block">
            <Button className="w-full">Go to Sign In</Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {!searchParams.get('token') && (
            <Input
              label="Reset Token"
              placeholder="Paste reset token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
          )}
          <Input
            label="New Password"
            type={show ? 'text' : 'password'}
            placeholder="Min 8 chars, upper, lower, number, symbol"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            rightElement={
              <button
                type="button"
                onClick={() => setShow((prev) => !prev)}
                aria-label={show ? 'Hide password' : 'Show password'}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {show ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
              </button>
            }
          />
          <Input
            label="Confirm New Password"
            type={show ? 'text' : 'password'}
            placeholder="Re-enter password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            error={error}
          />
          <Button type="submit" size="lg" className="w-full" disabled={submitting}>
            {submitting ? 'Updating...' : 'Update Password'}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}

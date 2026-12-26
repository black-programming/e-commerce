import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import * as authService from '../../services/authService';
import { SAMPLE_ORDERS } from '../../utils/mockData';
import { AccountShell } from './AccountShell';

export function AccountOverviewPage() {
  const { user, updateUserProfile, logout } = useAuth();
  const { cartCount, wishlistIds, showToast } = useStore();
  const navigate = useNavigate();

  const [profile, setProfile] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState(null);

  useEffect(() => {
    if (user) {
      setProfile({ name: user.name || '', phone: user.phone || '' });
    }
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileError('');
    setSavingProfile(true);
    try {
      await updateUserProfile({
        name: profile.name.trim(),
        phone: profile.phone.trim() || null,
      });
      showToast('Profile updated successfully');
    } catch (err) {
      setProfileError(err.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordFeedback(null);
    if (passwords.newPassword !== passwords.confirmPassword) {
      setPasswordFeedback({ type: 'error', text: 'New passwords do not match.' });
      return;
    }

    setSavingPassword(true);
    try {
      await authService.changePassword(passwords);
      showToast('Password updated. Please sign in again.');
      await logout();
      navigate('/login');
    } catch (err) {
      setPasswordFeedback({
        type: 'error',
        text: err.message || 'Unable to update password.',
      });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <AccountShell title="Profile Overview">
      <div className="space-y-6">
        {/* Quick Stats */}
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { label: 'Account Role', value: user?.role || 'CUSTOMER' },
            { label: 'Saved Wishlist', value: wishlistIds.length },
            { label: 'Sample Orders', value: SAMPLE_ORDERS.length + (cartCount > 0 ? 0 : 0) },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5"
            >
              <p className="text-xs font-medium text-[var(--text-muted)] uppercase">{stat.label}</p>
              <p className="font-mono-num mt-1 text-xl font-bold text-[var(--text-primary)]">
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        {/* Personal Information */}
        <form
          onSubmit={handleSaveProfile}
          className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-6"
        >
          <h1 className="text-lg font-semibold text-[var(--text-primary)]">
            Personal Information
          </h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Signed in as {user?.email}
          </p>

          {profileError && (
            <p className="mt-3 text-xs font-medium text-[var(--color-danger)]">{profileError}</p>
          )}

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Input
              label="Full Name"
              required
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
            />
            <Input label="Email Address" type="email" value={user?.email || ''} disabled />
            <Input
              label="Phone Number"
              placeholder="+91 98765 43210"
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
            />
          </div>

          <div className="mt-6">
            <Button type="submit" disabled={savingProfile}>
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>

        {/* Change Password */}
        <form
          onSubmit={handleChangePassword}
          className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-6"
        >
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">Change Password</h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Changing your password will sign out active sessions for security.
          </p>

          {passwordFeedback && (
            <p className="mt-3 text-xs font-medium text-[var(--color-danger)]">
              {passwordFeedback.text}
            </p>
          )}

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <Input
              label="Current Password"
              type="password"
              required
              value={passwords.currentPassword}
              onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
            />
            <Input
              label="New Password"
              type="password"
              required
              value={passwords.newPassword}
              onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
            />
            <Input
              label="Confirm New Password"
              type="password"
              required
              value={passwords.confirmPassword}
              onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
            />
          </div>

          <div className="mt-6">
            <Button type="submit" variant="outline" disabled={savingPassword}>
              {savingPassword ? 'Updating...' : 'Update Password'}
            </Button>
          </div>
        </form>
      </div>
    </AccountShell>
  );
}

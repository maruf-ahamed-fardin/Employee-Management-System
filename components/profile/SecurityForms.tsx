'use client';

import React, { useState } from 'react';
import { KeyRound, Laptop, LogOut, Loader2, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

export function SecurityForms() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [changingPass, setChangingPass] = useState(false);
  const [signingOutOthers, setSigningOutOthers] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters long');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New password and confirmation do not match');
      return;
    }

    setChangingPass(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to change password');

      toast.success('Your password has been changed successfully');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      toast.error(err.message || 'Error changing password');
    } finally {
      setChangingPass(false);
    }
  };

  const handleSignOutOthers = async () => {
    setSigningOutOthers(true);
    try {
      const res = await fetch('/api/auth/logout-others', { method: 'POST' });
      if (!res.ok) throw new Error('Failed to revoke other sessions');
      toast.success('Signed out from all other devices successfully');
    } catch (err: any) {
      toast.error(err.message || 'Error signing out from other devices');
    } finally {
      setSigningOutOthers(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Change Password Card */}
      <section className="rounded-md border bg-card shadow-xs">
        <div className="border-b px-4 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-semibold text-foreground">Change Password</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Choose a strong, unique password to safeguard your account.
            </p>
          </div>
        </div>

        <form onSubmit={handleChangePassword} className="max-w-lg space-y-4 p-4 sm:p-6">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Current Password</label>
            <div className="relative">
              <Input
                type={showCurrent ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter your current password"
                className="pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowCurrent(!showCurrent)}
                aria-label={showCurrent ? 'Hide password' : 'Show password'}
                className="absolute right-1 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                {showCurrent ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">New Password</label>
            <div className="relative">
              <Input
                type={showNew ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                aria-label={showNew ? 'Hide password' : 'Show password'}
                className="absolute right-1 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                {showNew ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Confirm New Password</label>
            <Input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your new password"
              required
            />
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              disabled={changingPass || !newPassword || !currentPassword}
            >
              {changingPass ? (
                <Loader2 className="size-4 animate-spin mr-1.5" />
              ) : (
                <KeyRound className="size-4 mr-1.5" />
              )}
              <span>Update Password</span>
            </Button>
          </div>
        </form>
      </section>

      {/* Active Sessions & Remote Revocation Card */}
      <section className="rounded-md border bg-card shadow-xs">
        <div className="border-b px-4 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-semibold text-foreground">Device & Sign-in Sessions</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Devices and browsers where your account is currently signed in.
            </p>
          </div>
        </div>

        <div className="space-y-3 p-4 sm:p-6">
          {/* Current Session */}
          <div className="flex items-center justify-between rounded-sm border p-4">
            <div className="flex items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-muted text-muted-foreground">
                <Laptop className="size-4" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium text-foreground">Current Active Session</p>
                  <span className="inline-flex items-center gap-1.5 rounded-sm bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25">
                    <span aria-hidden className="size-1.5 rounded-full bg-emerald-500" />
                    This Device
                  </span>
                </div>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Web Browser · Windows 11 · Active now
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-3 border-t px-4 py-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <p className="text-sm font-medium text-foreground">Sign out of other devices</p>
            <p className="text-sm text-muted-foreground">
              Revoke active logins on all other computers, tablets, or phones immediately.
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={handleSignOutOthers}
            disabled={signingOutOthers}
            className="shrink-0 border-rose-300 text-rose-700 hover:bg-rose-50 hover:text-rose-800 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-950/40 dark:hover:text-rose-200"
          >
            {signingOutOthers ? (
              <Loader2 className="size-3.5 animate-spin mr-1.5" />
            ) : (
              <LogOut className="size-3.5 mr-1.5" />
            )}
            <span>Sign out all others</span>
          </Button>
        </div>
      </section>
    </div>
  );
}

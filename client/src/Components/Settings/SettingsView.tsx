"use client";

import { useSession, signOut } from "next-auth/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/Components/Dialogs/ConfirmDialog";
import { PasswordInput } from "@/Components/Dialogs/PasswordInput";
import { ReauthDialog } from "@/Components/Dialogs/ReauthDialog";
import { AvatarPicker } from "@/Components/Forms/AvatarPicker";
import { ProfilePictureEditor } from "@/Components/Forms/ProfilePictureEditor";
import { Button } from "@/Components/Ui/Button";
import { Input } from "@/Components/Ui/Input";
import { Label } from "@/Components/Ui/Label";
import { Skeleton } from "@/Components/Ui/Skeleton";
import { Switch } from "@/Components/Ui/Switch";
import { apiFetch } from "@/Lib/Api/BrowserFetch";
import type { Preferences } from "@/Types/Contract";

interface ProfileState {
  email: string;
  username: string;
  name: string;
  image: string;
  hasPassword: boolean;
}

export function SettingsView({ cloudinaryEnabled }: { cloudinaryEnabled: boolean }) {
  const { update } = useSession();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<ProfileState>({
    email: "",
    username: "",
    name: "",
    image: "/Avatars/Female01.svg",
    hasPassword: false,
  });
  const [prefs, setPrefs] = useState<Preferences>({
    timezone: "UTC",
    emailEnabled: true,
    inAppEnabled: true,
    soonMinutes: { FIVE_HOUR: 30, WEEKLY: 180, MONTHLY: 1440 },
    quietHours: null,
  });

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const [deleteReauthOpen, setDeleteReauthOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [reauthPassword, setReauthPassword] = useState<string | undefined>(undefined);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [profileRes, prefsRes] = await Promise.all([
          apiFetch("/api/account/profile"),
          apiFetch("/api/preferences"),
        ]);
        if (profileRes.ok && active) {
          const data = (await profileRes.json()) as ProfileState;
          setProfile(data);
        }
        if (prefsRes.ok && active) {
          const prefsData = (await prefsRes.json()) as Preferences;
          setPrefs(prefsData);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  async function handleSaveProfile(event: React.FormEvent) {
    event.preventDefault();
    setSavingProfile(true);
    try {
      const res = await apiFetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: profile.name,
          username: profile.username,
          image: profile.image,
        }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        throw new Error(err?.error?.message ?? "Failed to update profile");
      }
      await update();
      toast.success("Profile updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update profile");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSavePrefs(event: React.FormEvent) {
    event.preventDefault();
    setSavingPrefs(true);
    try {
      const res = await apiFetch("/api/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(prefs),
      });
      if (!res.ok) throw new Error("Failed to update preferences");
      toast.success("Alert preferences saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update preferences");
    } finally {
      setSavingPrefs(false);
    }
  }

  async function handleChangePassword(event: React.FormEvent) {
    event.preventDefault();
    setSavingPassword(true);
    try {
      const res = await apiFetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        throw new Error(err?.error?.message ?? "Could not change password");
      }
      toast.success("Password updated. Please sign in again.");
      await signOut({ callbackUrl: "/sign-in" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to change password");
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleDeleteAccount() {
    setDeleting(true);
    try {
      const res = await apiFetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: reauthPassword }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        throw new Error(err?.error?.message ?? "Could not delete account");
      }
      toast.success("Account deleted");
      await signOut({ callbackUrl: "/" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete account");
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <Skeleton className="h-8 w-36" />
        <Skeleton className="h-72 w-full rounded-[20px]" />
        <Skeleton className="h-64 w-full rounded-[20px]" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage your profile, notifications, and account security.
        </p>
      </div>

      <form
        onSubmit={handleSaveProfile}
        className="rounded-lg border border-border bg-card p-5 space-y-4"
      >
        <h2 className="text-base font-semibold">Profile & Picture</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="settings-name">Display name</Label>
            <Input
              id="settings-name"
              value={profile.name}
              onChange={(e) => setProfile((prev) => ({ ...prev, name: e.target.value }))}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="settings-username">Username</Label>
            <Input
              id="settings-username"
              value={profile.username}
              onChange={(e) => setProfile((prev) => ({ ...prev, username: e.target.value }))}
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="settings-email">Email</Label>
          <Input id="settings-email" value={profile.email} disabled />
        </div>

        <div className="space-y-3">
          <Label>Profile picture</Label>
          <ProfilePictureEditor
            name={profile.name || profile.username}
            value={profile.image}
            onChange={(image) => setProfile((prev) => ({ ...prev, image }))}
            cloudinaryEnabled={cloudinaryEnabled}
          />
          <AvatarPicker
            value={profile.image}
            onChange={(image) => setProfile((prev) => ({ ...prev, image }))}
            cloudinaryEnabled={false}
          />
        </div>

        <div className="flex justify-end">
          <Button type="submit" disabled={savingProfile}>
            {savingProfile ? "Saving..." : "Save profile"}
          </Button>
        </div>
      </form>

      <form
        onSubmit={handleSavePrefs}
        className="rounded-lg border border-border bg-card p-5 space-y-4"
      >
        <h2 className="text-base font-semibold">Timezone & Alerts</h2>

        <div className="space-y-1.5">
          <Label htmlFor="settings-timezone">Timezone (IANA)</Label>
          <Input
            id="settings-timezone"
            value={prefs.timezone}
            onChange={(e) => setPrefs((prev) => ({ ...prev, timezone: e.target.value }))}
            required
          />
        </div>

        <div className="flex items-center justify-between py-1">
          <div>
            <p className="text-sm font-medium">In-app notifications</p>
            <p className="text-xs text-muted-foreground">Show alerts in the app bell and feed</p>
          </div>
          <Switch
            checked={prefs.inAppEnabled}
            onCheckedChange={(checked) => setPrefs((prev) => ({ ...prev, inAppEnabled: checked }))}
          />
        </div>

        <div className="flex items-center justify-between py-1">
          <div>
            <p className="text-sm font-medium">Email notifications</p>
            <p className="text-xs text-muted-foreground">Send reset reminders by email</p>
          </div>
          <Switch
            checked={prefs.emailEnabled}
            onCheckedChange={(checked) => setPrefs((prev) => ({ ...prev, emailEnabled: checked }))}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1">
            <Label htmlFor="soon-5h">5-hour soon (min)</Label>
            <Input
              id="soon-5h"
              type="number"
              min={1}
              max={300}
              value={prefs.soonMinutes.FIVE_HOUR}
              onChange={(e) =>
                setPrefs((prev) => ({
                  ...prev,
                  soonMinutes: {
                    ...prev.soonMinutes,
                    FIVE_HOUR: Number.parseInt(e.target.value, 10) || 30,
                  },
                }))
              }
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="soon-wk">Weekly soon (min)</Label>
            <Input
              id="soon-wk"
              type="number"
              min={1}
              max={10080}
              value={prefs.soonMinutes.WEEKLY}
              onChange={(e) =>
                setPrefs((prev) => ({
                  ...prev,
                  soonMinutes: {
                    ...prev.soonMinutes,
                    WEEKLY: Number.parseInt(e.target.value, 10) || 180,
                  },
                }))
              }
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="soon-mo">Monthly soon (min)</Label>
            <Input
              id="soon-mo"
              type="number"
              min={1}
              max={43200}
              value={prefs.soonMinutes.MONTHLY}
              onChange={(e) =>
                setPrefs((prev) => ({
                  ...prev,
                  soonMinutes: {
                    ...prev.soonMinutes,
                    MONTHLY: Number.parseInt(e.target.value, 10) || 1440,
                  },
                }))
              }
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" disabled={savingPrefs}>
            {savingPrefs ? "Saving..." : "Save preferences"}
          </Button>
        </div>
      </form>

      {profile.hasPassword ? (
        <form
          onSubmit={handleChangePassword}
          className="rounded-lg border border-border bg-card p-5 space-y-4"
        >
          <h2 className="text-base font-semibold">Change Password</h2>
          <div className="space-y-1.5">
            <Label htmlFor="current-password">Current password</Label>
            <PasswordInput
              id="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="new-password">New password (12+ characters)</Label>
            <PasswordInput
              id="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={12}
              required
            />
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={savingPassword}>
              {savingPassword ? "Updating..." : "Update password"}
            </Button>
          </div>
        </form>
      ) : null}

      <div className="rounded-lg border border-destructive/40 bg-card p-5 space-y-3">
        <h2 className="text-base font-semibold text-destructive">Delete Account</h2>
        <p className="text-sm text-muted-foreground">
          Permanently remove your account, tracked agents, uploaded images, and widget tokens.
        </p>
        <Button type="button" variant="destructive" onClick={() => setDeleteReauthOpen(true)}>
          Delete account
        </Button>
      </div>

      <ReauthDialog
        open={deleteReauthOpen}
        hasPassword={profile.hasPassword}
        title="Verify identity to delete account"
        description="Please confirm your identity before permanently deleting your account."
        onVerified={(password) => {
          setReauthPassword(password);
          setDeleteConfirmOpen(true);
        }}
        onOpenChange={setDeleteReauthOpen}
      />

      <ConfirmDialog
        open={deleteConfirmOpen}
        title="Permanently delete your account?"
        description="This action cannot be undone."
        confirmLabel="Delete permanently"
        destructive
        loading={deleting}
        onConfirm={handleDeleteAccount}
        onOpenChange={setDeleteConfirmOpen}
      />
    </div>
  );
}

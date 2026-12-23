"use client";

import { Info } from "lucide-react";
import { useSession, signOut } from "next-auth/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/Components/Dialogs/ConfirmDialog";
import { PasswordInput } from "@/Components/Dialogs/PasswordInput";
import { ReauthDialog } from "@/Components/Dialogs/ReauthDialog";
import { AvatarPicker } from "@/Components/Forms/AvatarPicker";
import { ProfilePictureEditor } from "@/Components/Forms/ProfilePictureEditor";
import { ActionButton, PageReveal, type ActionStatus } from "@/Components/Motion/MotionPrimitives";
import { Button } from "@/Components/Ui/Button";
import { ComboboxSelect } from "@/Components/Ui/ComboboxSelect";
import { Input } from "@/Components/Ui/Input";
import { Label } from "@/Components/Ui/Label";
import { SettingsSkeleton } from "@/Components/Ui/PageSkeletons";
import { Switch } from "@/Components/Ui/Switch";
import { Tooltip } from "@/Components/Ui/Tooltip";
import { apiFetch } from "@/Lib/Api/BrowserFetch";
import type { Preferences } from "@/Types/Contract";

const PRESET_TIMEZONES = [
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Asia/Tokyo",
  "Asia/Seoul",
  "Asia/Singapore",
  "Asia/Manila",
  "Asia/Kolkata",
  "Australia/Sydney",
];

function getTimezoneOptions(): string[] {
  try {
    const supported = Intl.supportedValuesOf("timeZone");
    if (supported.length > 0) return supported;
  } catch {}
  return PRESET_TIMEZONES;
}

interface ProfileState {
  email: string;
  username: string;
  name: string;
  image: string;
  hasPassword: boolean;
  googleImage?: string | null;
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
  const [profileStatus, setProfileStatus] = useState<ActionStatus>("idle");
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsStatus, setPrefsStatus] = useState<ActionStatus>("idle");
  const [testingEmail, setTestingEmail] = useState(false);
  const [testEmailResult, setTestEmailResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState<ActionStatus>("idle");

  const [deleteReauthOpen, setDeleteReauthOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [pendingUpdate, setPendingUpdate] = useState<"profile" | "prefs" | "password" | null>(null);
  const [customTimezoneMode, setCustomTimezoneMode] = useState(false);
  const [reauthPassword, setReauthPassword] = useState<string | undefined>(undefined);
  const timezoneOptions = getTimezoneOptions();
  const isPresetTimezone = timezoneOptions.includes(prefs.timezone);
  const showCustomTimezoneInput = customTimezoneMode || !isPresetTimezone;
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

  async function handleSendTestEmail() {
    if (testingEmail) return;
    setTestingEmail(true);
    setTestEmailResult(null);
    try {
      const res = await apiFetch("/api/settings/test-email", { method: "POST" });
      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; toEmail?: string; status?: number; messageId?: string | null; error?: { message?: string } }
        | null;
      if (!res.ok) {
        const msg = data?.error?.message ?? `Email test failed (${res.status})`;
        setTestEmailResult({ ok: false, message: msg });
        toast.error(msg);
        return;
      }
      const msg = `Sent to ${data?.toEmail ?? profile.email} (HTTP ${data?.status ?? 201}${
        data?.messageId ? `, ID ${data.messageId}` : ""
      })`;
      setTestEmailResult({ ok: true, message: msg });
      toast.success("Test email sent via Brevo");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not send test email";
      setTestEmailResult({ ok: false, message: msg });
      toast.error(msg);
    } finally {
      setTestingEmail(false);
    }
  }

  function handleSaveProfile(event: React.FormEvent) {
    event.preventDefault();
    setPendingUpdate("profile");
  }

  async function executeSaveProfile() {
    setSavingProfile(true);
    setProfileStatus("loading");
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
      window.dispatchEvent(
        new CustomEvent("idledesk:profile-updated", {
          detail: {
            name: profile.name,
            username: profile.username,
            image: profile.image,
          },
        })
      );
      setProfileStatus("success");
      setPendingUpdate(null);
      toast.success("Profile updated");
      setTimeout(() => setProfileStatus("idle"), 1600);
    } catch (err) {
      setProfileStatus("error");
      toast.error(err instanceof Error ? err.message : "Failed to update profile");
      setTimeout(() => setProfileStatus("idle"), 1600);
    } finally {
      setSavingProfile(false);
    }
  }

  function handleSavePrefs(event: React.FormEvent) {
    event.preventDefault();
    setPendingUpdate("prefs");
  }

  async function executeSavePrefs() {
    setSavingPrefs(true);
    setPrefsStatus("loading");
    try {
      const res = await apiFetch("/api/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(prefs),
      });
      if (!res.ok) throw new Error("Failed to update preferences");
      setPrefsStatus("success");
      setPendingUpdate(null);
      toast.success("Alert preferences saved");
      setTimeout(() => setPrefsStatus("idle"), 1600);
    } catch (err) {
      setPrefsStatus("error");
      toast.error(err instanceof Error ? err.message : "Failed to update preferences");
      setTimeout(() => setPrefsStatus("idle"), 1600);
    } finally {
      setSavingPrefs(false);
    }
  }

  function handleChangePassword(event: React.FormEvent) {
    event.preventDefault();
    setPendingUpdate("password");
  }

  async function executeChangePassword() {
    setSavingPassword(true);
    setPasswordStatus("loading");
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
      setPasswordStatus("success");
      setPendingUpdate(null);
      toast.success("Password updated. Please sign in again.");
      await signOut({ callbackUrl: "/sign-in" });
    } catch (err) {
      setPasswordStatus("error");
      toast.error(err instanceof Error ? err.message : "Failed to change password");
      setTimeout(() => setPasswordStatus("idle"), 1600);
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

  return (
    <PageReveal
      loading={loading}
      skeleton={<SettingsSkeleton />}
      className="mx-auto max-w-2xl space-y-8"
    >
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
        <div className="space-y-1">
          <h2 className="text-base font-semibold">Profile & Picture</h2>
          <p className="text-xs text-muted-foreground">
            Your name, username, and avatar appear in the sidebar, header, and alert emails.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <Label htmlFor="settings-name">Display name</Label>
              <Tooltip content="Shown in the sidebar, header menu, and email greetings.">
                <Info className="size-3.5 text-muted-foreground" />
              </Tooltip>
            </div>
            <Input
              id="settings-name"
              value={profile.name}
              onChange={(e) => setProfile((prev) => ({ ...prev, name: e.target.value }))}
              required
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <Label htmlFor="settings-username">Username</Label>
              <Tooltip content="Unique lowercase handle for your IdleDesk account.">
                <Info className="size-3.5 text-muted-foreground" />
              </Tooltip>
            </div>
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
          <p className="text-xs text-muted-foreground">
            Used for sign-in and reset notifications. Managed by your authentication provider.
          </p>
        </div>

        <div className="space-y-3">
          <Label>Profile picture</Label>
          <ProfilePictureEditor
            name={profile.name || profile.username}
            value={profile.image}
            googleImage={profile.googleImage}
            onChange={(image) => {
              setProfile((prev) => ({ ...prev, image }));
              window.dispatchEvent(
                new CustomEvent("idledesk:profile-updated", {
                  detail: {
                    name: profile.name,
                    username: profile.username,
                    image,
                  },
                })
              );
            }}
            cloudinaryEnabled={cloudinaryEnabled}
          />
          <AvatarPicker
            value={profile.image}
            onChange={(image) => {
              setProfile((prev) => ({ ...prev, image }));
              window.dispatchEvent(
                new CustomEvent("idledesk:profile-updated", {
                  detail: {
                    name: profile.name,
                    username: profile.username,
                    image,
                  },
                })
              );
            }}
            cloudinaryEnabled={false}
          />
        </div>

        <div className="flex justify-end">
          <ActionButton type="submit" status={profileStatus} disabled={savingProfile}>
            {savingProfile ? "Saving..." : "Save profile"}
          </ActionButton>
        </div>
      </form>

      <form
        onSubmit={handleSavePrefs}
        className="rounded-lg border border-border bg-card p-5 space-y-4"
      >
        <div className="space-y-1">
          <h2 className="text-base font-semibold">Timezone & Alerts</h2>
          <p className="text-xs text-muted-foreground">
            Control how local reset timestamps, Today badges, and Soon reminders are calculated.
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-1.5">
            <Label htmlFor="settings-timezone-select">Timezone (IANA)</Label>
            <Tooltip content="Determines local reset times, Today badges, and email timestamps.">
              <Info className="size-3.5 text-muted-foreground" />
            </Tooltip>
          </div>
          <ComboboxSelect
            id="settings-timezone-select"
            value={showCustomTimezoneInput ? "__custom__" : prefs.timezone}
            options={timezoneOptions.map((tz) => ({ value: tz, label: tz }))}
            placeholder="Select timezone..."
            searchPlaceholder="Search timezone (e.g. Asia/Manila)..."
            customOptionLabel="Custom timezone..."
            onSelect={(selected) => {
              if (selected === "__custom__") {
                setCustomTimezoneMode(true);
              } else {
                setCustomTimezoneMode(false);
                setPrefs((prev) => ({ ...prev, timezone: selected }));
              }
            }}
          />
          {showCustomTimezoneInput ? (
            <Input
              id="settings-timezone"
              value={prefs.timezone}
              onChange={(e) => setPrefs((prev) => ({ ...prev, timezone: e.target.value }))}
              placeholder="e.g. America/Argentina/Buenos_Aires"
              required
            />
          ) : null}
          <p className="text-xs text-muted-foreground">
            Pick an IANA timezone or choose Custom timezone to enter one manually.
          </p>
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

        <div className="space-y-2 py-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-medium">Email notifications</p>
              <p className="text-xs text-muted-foreground">Send reset reminders by email</p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="xs"
                variant="outline"
                disabled={testingEmail}
                onClick={handleSendTestEmail}
              >
                {testingEmail ? "Sending..." : "Send test email"}
              </Button>
              <Switch
                checked={prefs.emailEnabled}
                onCheckedChange={(checked) => setPrefs((prev) => ({ ...prev, emailEnabled: checked }))}
              />
            </div>
          </div>
          {testEmailResult ? (
            <p
              className={`text-xs ${
                testEmailResult.ok ? "text-ready" : "text-destructive"
              }`}
              role="status"
            >
              {testEmailResult.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-2 pt-1">
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-medium">Soon alert lead times</span>
            <Tooltip content="How many minutes before a quota resets to trigger a Soon warning.">
              <Info className="size-3.5 text-muted-foreground" />
            </Tooltip>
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
        </div>

        <div className="flex justify-end">
          <ActionButton type="submit" status={prefsStatus} disabled={savingPrefs}>
            {savingPrefs ? "Saving..." : "Save preferences"}
          </ActionButton>
        </div>
      </form>

      {profile.hasPassword ? (
        <form
          onSubmit={handleChangePassword}
          className="rounded-lg border border-border bg-card p-5 space-y-4"
        >
          <div className="space-y-1">
            <h2 className="text-base font-semibold">Change Password</h2>
            <p className="text-xs text-muted-foreground">
              Use at least 12 characters. Updating your password signs you out of active sessions.
            </p>
          </div>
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
            <ActionButton type="submit" status={passwordStatus} disabled={savingPassword}>
              {savingPassword ? "Updating..." : "Update password"}
            </ActionButton>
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

      <ConfirmDialog
        open={pendingUpdate !== null}
        title={
          pendingUpdate === "profile"
            ? "Save profile changes?"
            : pendingUpdate === "prefs"
              ? "Save alert preferences?"
              : "Update password?"
        }
        description={
          pendingUpdate === "profile"
            ? "Confirm updating your name, username, and avatar."
            : pendingUpdate === "prefs"
              ? "Confirm updating your timezone and notification preferences."
              : "Confirm changing your password. You will be signed out to sign back in."
        }
        confirmLabel="Yes, update"
        cancelLabel="No"
        loading={savingProfile || savingPrefs || savingPassword}
        onConfirm={() => {
          if (pendingUpdate === "profile") return executeSaveProfile();
          if (pendingUpdate === "prefs") return executeSavePrefs();
          if (pendingUpdate === "password") return executeChangePassword();
        }}
        onOpenChange={(open) => {
          if (!open && !savingProfile && !savingPrefs && !savingPassword) {
            setPendingUpdate(null);
          }
        }}
      />
    </PageReveal>
  );
}

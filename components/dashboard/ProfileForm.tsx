"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { COUNTRIES, PHONE_HINT } from "@/lib/config";

export interface ProfileValues {
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  dateOfBirth: string;
  street: string;
  city: string;
  country: string;
  postalCode: string;
}

type Errors = Partial<Record<keyof ProfileValues | "password", string>>;

/**
 * Buyer profile. Required before buying skins or tokens; accounts created via
 * "Sign in with Steam" start empty. Email is not verified.
 */
export function ProfileForm({
  initial,
  canSetPassword,
  next,
}: {
  initial: ProfileValues;
  /** Steam-only accounts may add a password to also log in with email. */
  canSetPassword: boolean;
  /** Where to send the user after saving (e.g. back to checkout). */
  next?: string;
}) {
  const router = useRouter();
  const [v, setV] = useState<ProfileValues>(initial);
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const set = (k: keyof ProfileValues, value: string) => {
    setV((f) => ({ ...f, [k]: value }));
    setSaved(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setServerError(null);
    try {
      const res = await fetch("/api/account/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...v, password: canSetPassword ? password : "" }),
      });
      const data = await res.json();
      if (!res.ok) {
        const flat: Errors = {};
        for (const [k, msgs] of Object.entries(data.fields ?? {})) {
          if (Array.isArray(msgs) && msgs[0]) flat[k as keyof Errors] = String(msgs[0]);
        }
        setErrors(flat);
        throw new Error(data.error || "Could not save your profile");
      }
      setSaved(true);
      setPassword("");
      if (next) {
        router.push(next);
      }
      router.refresh();
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Could not save your profile");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="card-surface space-y-5 p-6" noValidate>
      <Field label="Email" type="email" value={v.email} onChange={(x) => set("email", x)} error={errors.email} autoComplete="email"
        hint="Used for receipts and order updates." />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="First name" value={v.firstName} onChange={(x) => set("firstName", x)} error={errors.firstName} autoComplete="given-name" />
        <Field label="Last name" value={v.lastName} onChange={(x) => set("lastName", x)} error={errors.lastName} autoComplete="family-name" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Phone number" type="tel" value={v.phone} onChange={(x) => set("phone", x)} error={errors.phone} autoComplete="tel"
          hint={`Include country code, e.g. ${PHONE_HINT}`} />
        <Field label="Date of birth" type="date" value={v.dateOfBirth} onChange={(x) => set("dateOfBirth", x)} error={errors.dateOfBirth} autoComplete="bday" />
      </div>
      <Field label="Street" value={v.street} onChange={(x) => set("street", x)} error={errors.street} autoComplete="address-line1" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="City" value={v.city} onChange={(x) => set("city", x)} error={errors.city} autoComplete="address-level2" />
        <Field label="Postal code" value={v.postalCode} onChange={(x) => set("postalCode", x)} error={errors.postalCode} autoComplete="postal-code" />
        <label className="block">
          <span className="engraved mb-1 block text-[9px] text-sage">Country</span>
          <select value={v.country} onChange={(e) => set("country", e.target.value)} className="field" autoComplete="country-name">
            {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          {errors.country && <span className="mt-1 block text-xs text-loss">{errors.country}</span>}
        </label>
      </div>

      {canSetPassword && (
        <Field label="Password (optional)" type="password" value={password} onChange={setPassword} error={errors.password}
          autoComplete="new-password"
          hint="Set one to also log in with your email. Otherwise keep signing in through Steam." />
      )}

      {serverError && <p className="text-sm text-loss">{serverError}</p>}
      {saved && !serverError && <p className="text-sm text-profit">Profile saved.</p>}

      <button type="submit" disabled={busy} className="btn-gold w-full">
        {busy ? "Saving…" : next ? "Save and continue" : "Save profile"}
      </button>
    </form>
  );
}

function Field({
  label, value, onChange, error, type = "text", hint, autoComplete,
}: {
  label: string; value: string; onChange: (v: string) => void; error?: string;
  type?: string; hint?: string; autoComplete?: string;
}) {
  return (
    <label className="block">
      <span className="engraved mb-1 block text-[9px] text-sage">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        aria-invalid={!!error}
        className={`field ${error ? "!border-loss" : ""}`}
      />
      {error ? (
        <span className="mt-1 block text-xs text-loss">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-sage">{hint}</span>
      ) : null}
    </label>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCurrency } from "@/components/providers";
import { PaymentLogos } from "@/components/PaymentLogos";
import { TOKEN, formatTokens } from "@/lib/tokens";
import { toGbpMinor } from "@/lib/currency";
import { CONTACT_EMAIL } from "@/lib/config";

/** Token packages offered as one-click presets. */
const PACKAGES = [1000, 2500, 5000, 10000];

/**
 * HIGHLAND TOKENS calculator: the customer pays in EUR/USD/GBP and receives
 * tokens. The account never holds fiat — only tokens.
 */
export function TopUpForm({ profileComplete = true }: { profileComplete?: boolean }) {
  const router = useRouter();
  const { meta, currency } = useCurrency();
  const [amount, setAmount] = useState<string>(() => priceFor(2500, meta.rate));
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [agreed, setAgreed] = useState(false);

  // Re-price the default pack when the display currency changes.
  useEffect(() => {
    setAmount(priceFor(2500, meta.rate));
  }, [meta.rate]);

  const parsed = Number.parseFloat(amount);
  const valid = Number.isFinite(parsed) && parsed > 0;
  const tokens = valid ? toGbpMinor(parsed, currency) : 0;
  const money = (v: number) =>
    new Intl.NumberFormat(meta.locale, { style: "currency", currency: meta.code }).format(v);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!valid || tokens < 1) return setError("Enter a valid amount");
    if (!agreed) return setError("Please accept the Terms and policies to continue");
    setSubmitting(true);
    try {
      const res = await fetch("/api/wallet/topup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: parsed, currency: meta.code }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Purchase failed");

      if (data.hppUrl) {
        window.location.href = data.hppUrl;
        return;
      }

      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Purchase failed");
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="card-surface space-y-5 p-6">
      {!profileComplete && (
        <div className="rounded-md border border-warn/40 bg-warn/5 p-3 text-sm">
          <p className="text-parchment">Complete your profile to buy tokens.</p>
          <p className="mt-1 text-[12px] text-sage">We need your email, name and address for the payment and your receipt.</p>
          <Link href="/dashboard/profile?next=/dashboard/wallet" className="btn-gold mt-3 inline-flex text-sm">Complete profile</Link>
        </div>
      )}
      <div>
        <p className="engraved mb-2 text-[10px] text-sage">Choose a token pack</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {PACKAGES.map((t) => {
            const price = priceFor(t, meta.rate);
            const active = amount === price;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setAmount(price)}
                className={`rounded-md border px-2 py-2 text-center transition-colors ${
                  active ? "border-gold bg-gold/10" : "border-hairline hover:border-gold/40"
                }`}
              >
                <span className={`block whitespace-nowrap font-mono text-[13px] ${active ? "text-gold" : "text-parchment/90"}`}>
                  {formatTokens(t)}
                </span>
                <span className="block font-mono text-[11px] text-sage">{money(Number(price))}</span>
              </button>
            );
          })}
        </div>
      </div>

      <label className="block">
        <span className="engraved mb-1 block text-[9px] text-sage">You pay ({meta.code})</span>
        <div className="flex items-center gap-2 rounded-md border border-hairline bg-well/60 px-3 focus-within:border-gold/40">
          <span className="font-mono text-sage">{meta.symbol}</span>
          <input
            type="number"
            min="0.01"
            step="0.01"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full bg-transparent py-2.5 font-mono text-parchment focus:outline-none"
            aria-label={`Amount to pay in ${meta.code}`}
          />
        </div>
      </label>

      <div className="rounded-md border border-hairline bg-well/40 p-3 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-sage">You receive</span>
          <span className="font-mono text-lg text-gold">{formatTokens(tokens)}</span>
        </div>
        <p className="mt-1 text-[11px] text-sage">
          Rate: {money(Number(priceFor(TOKEN.perUsd, meta.rate)))} = {formatTokens(TOKEN.perUsd)}. Tokens are spent on skins in this store only.
        </p>
      </div>

      <label className="flex items-start gap-2.5 text-sm text-sage">
        <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 accent-[#E8B44A]" />
        <span>
          I agree to the{" "}
          <Link href="/legal/terms" className="text-teal hover:underline">Terms &amp; Conditions</Link>,{" "}
          <Link href="/legal/payment" className="text-teal hover:underline">Payment Policy</Link> and{" "}
          <Link href="/legal/balance" className="text-teal hover:underline">{TOKEN.name} Policy</Link>.
          Unused purchased tokens can be refunded by contacting {CONTACT_EMAIL}.
        </span>
      </label>

      {error && <p className="text-sm text-loss">{error}</p>}

      <button type="submit" disabled={!profileComplete || submitting || !valid || tokens < 1 || !agreed} className="btn-gold w-full">
        {submitting
          ? "Redirecting to payment…"
          : valid && tokens > 0
            ? `Buy ${formatTokens(tokens)} for ${money(parsed)}`
            : "Buy tokens"}
      </button>

      <div className="flex items-center justify-between border-t border-hairline pt-4">
        <span className="text-[11px] text-sage">Secured payment</span>
        <PaymentLogos />
      </div>
    </form>
  );
}

/** Price (major units, 2dp string) of `tokens` HT in a currency with `rate` per USD. */
function priceFor(tokens: number, rate: number): string {
  return ((tokens / TOKEN.perUsd) * rate).toFixed(2);
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "./providers";
import { useCurrency } from "./currency-helpers";
import { PaymentLogos } from "./PaymentLogos";
import { VALUES } from "@/lib/config";
import { TOKEN, formatTokens } from "@/lib/tokens";

export function CheckoutForm({
  seller,
  balanceMinor,
  profileComplete,
  steamLinked,
  steamName,
}: {
  seller: { name: string; address: string };
  balanceMinor: number;
  profileComplete: boolean;
  steamLinked: boolean;
  steamName: string | null;
}) {
  const cart = useCart();
  const { format } = useCurrency();
  const router = useRouter();
  const [paymentMethod, setPaymentMethod] = useState<"card" | "wallet">("card");
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalMinor = cart.subtotalMinor + VALUES.serviceFeeMinor;
  const canUseBalance = balanceMinor >= totalMinor;
  const canPay =
    profileComplete &&
    steamLinked &&
    agreed &&
    !submitting &&
    (paymentMethod === "card" || (paymentMethod === "wallet" && canUseBalance));

  if (cart.lines.length === 0) {
    return (
      <div className="rounded-lg border border-hairline bg-card p-10 text-center">
        <p className="text-sage">Your cart is empty.</p>
        <Link href="/catalog" className="btn-gold mt-4">Browse the catalog</Link>
      </div>
    );
  }

  const placeOrder = async () => {
    if (!canPay) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cart: cart.lines.map((l) => ({ id: l.id, quantity: l.quantity })),
          paymentMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Checkout failed");

      cart.clear();

      if (data.hppUrl) {
        window.location.href = data.hppUrl;
        return;
      }

      router.push(`/order/${data.reference}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setSubmitting(false);
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        {!profileComplete && (
          <section className="rounded-md border border-warn/40 bg-warn/5 p-4 text-sm">
            <p className="text-parchment">Complete your profile to buy.</p>
            <p className="mt-1 text-[12px] text-sage">
              We need your email, name, date of birth and address for the payment, your receipt and the invoice.
            </p>
            <Link href="/dashboard/profile?next=/checkout" className="btn-gold mt-3 inline-flex">Complete profile</Link>
          </section>
        )}

        {/* Steam delivery target */}
        <section className="card-surface p-5">
          <p className="engraved mb-3 text-[10px] text-gold">Delivery</p>
          {steamLinked ? (
            <div className="flex items-center gap-2 text-sm">
              <span className="rounded-full bg-profit/10 px-2 py-1 text-[11px] text-profit">Steam linked</span>
              <span className="text-sage">Skins are delivered by trade offer to</span>
              <span className="text-parchment">{steamName ?? "your Steam account"}</span>
            </div>
          ) : (
            <div className="rounded-md border border-warn/40 bg-warn/5 p-3 text-sm">
              <p className="text-parchment">Link your Steam account to receive skins.</p>
              <p className="mt-1 text-[12px] text-sage">
                We deliver every item via a Steam trade offer, so we need your Steam account and trade URL first.
              </p>
              <Link href="/dashboard/steam" className="btn-gold mt-3 inline-flex">Link Steam account</Link>
            </div>
          )}
        </section>

        {/* Payment method — Visa / Mastercard (HPP) or rust-skins.com wallet */}
        <section className="card-surface p-5">
          <div className="mb-4 flex items-center justify-between">
            <p className="engraved text-[10px] text-gold">Payment</p>
            <PaymentLogos />
          </div>

          <div className="space-y-3">
            {/* Visa / Mastercard HPP */}
            <label
              className={`flex cursor-pointer items-center justify-between rounded-lg border p-4 transition-all ${
                paymentMethod === "card"
                  ? "border-gold bg-gold/10 shadow-sm ring-1 ring-gold/30"
                  : "border-hairline bg-card/60 hover:border-gold/40"
              }`}
            >
              <div className="flex items-center gap-3">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="card"
                  checked={paymentMethod === "card"}
                  onChange={() => setPaymentMethod("card")}
                  className="accent-[#E8B44A]"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-parchment">Visa / Mastercard</span>
                    <span className="rounded-full bg-profit/10 px-2 py-0.5 text-[10px] font-medium text-profit">
                      Instant &amp; Secure
                    </span>
                  </div>
                  <span className="mt-0.5 block text-xs text-sage">
                    Pay securely with your credit or debit card
                  </span>
                </div>
              </div>
              <PaymentLogos />
            </label>

            {/* HIGHLAND TOKENS */}
            <label
              className={`flex cursor-pointer items-center justify-between rounded-lg border p-4 transition-all ${
                paymentMethod === "wallet"
                  ? "border-gold bg-gold/10 shadow-sm ring-1 ring-gold/30"
                  : "border-hairline bg-card/60 hover:border-gold/40"
              } ${!canUseBalance ? "opacity-75" : ""}`}
            >
              <div className="flex items-center gap-3">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="wallet"
                  checked={paymentMethod === "wallet"}
                  onChange={() => setPaymentMethod("wallet")}
                  disabled={!canUseBalance}
                  className="accent-[#E8B44A]"
                />
                <div>
                  <span className="block text-sm font-medium text-parchment">{TOKEN.name}</span>
                  <span className="mt-0.5 block text-xs text-sage">
                    {canUseBalance
                      ? `Pay ${formatTokens(totalMinor)} from your tokens`
                      : `You need ${formatTokens(totalMinor - balanceMinor)} more`}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <span className="font-mono text-sm text-gold">{formatTokens(balanceMinor)}</span>
                {!canUseBalance && (
                  <Link
                    href="/dashboard/wallet"
                    onClick={(e) => e.stopPropagation()}
                    className="block text-[11px] text-teal hover:underline"
                  >
                    Buy tokens
                  </Link>
                )}
              </div>
            </label>
          </div>
        </section>

        {/* Seller details — legal name & address on final page */}
        <section className="card-surface p-5 text-sm">
          <p className="engraved mb-3 text-[10px] text-gold">Seller</p>
          <p className="text-parchment">{seller.name}</p>
          <p className="text-sage">{seller.address}</p>
        </section>
      </div>

      {/* Summary + place order */}
      <aside className="h-fit rounded-lg border border-hairline bg-card p-5 lg:sticky lg:top-40">
        <p className="engraved mb-4 text-[10px] text-gold">Your order</p>
        <ul className="mb-4 space-y-2">
          {cart.lines.map((l) => (
            <li key={l.id} className="flex justify-between gap-2 text-sm">
              <span className="min-w-0 truncate text-sage">{l.name}{l.quantity > 1 ? ` × ${l.quantity}` : ""}</span>
              <span className="font-mono text-parchment">{format(l.priceMinor * l.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="space-y-1.5 border-t border-hairline pt-3 text-sm">
          <div className="flex justify-between"><dt className="text-sage">Subtotal</dt><dd className="font-mono text-parchment">{format(cart.subtotalMinor)}</dd></div>
          <div className="flex justify-between"><dt className="text-sage">Service fee</dt><dd className="font-mono text-parchment">{format(VALUES.serviceFeeMinor)}</dd></div>
        </dl>
        <div className="my-3 filigree-divider" />
        <div className="flex items-center justify-between">
          <span className="text-parchment">Total</span>
          <span className="font-mono text-xl text-gold">
            {paymentMethod === "wallet" ? formatTokens(totalMinor) : format(totalMinor)}
          </span>
        </div>
        <p className="mt-1 text-[11px] text-sage">
          {paymentMethod === "wallet" ? `≈ ${format(totalMinor)}` : `or ${formatTokens(totalMinor)}`} · Tax is included in the price.
        </p>

        <label className="mt-5 flex items-start gap-2.5 text-sm text-sage">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 accent-[#E8B44A]" />
          <span>
            I agree to the{" "}
            <Link href="/legal/terms" className="text-teal hover:underline">Terms &amp; Conditions</Link> and the{" "}
            <Link href="/legal/payment" className="text-teal hover:underline">Payment</Link>,{" "}
            <Link href="/legal/delivery" className="text-teal hover:underline">Digital Delivery</Link> and{" "}
            <Link href="/legal/refunds" className="text-teal hover:underline">Refund &amp; Cancellation</Link> Policies.
          </span>
        </label>

        {error && <p className="mt-3 text-sm text-loss">{error}</p>}

        <button type="button" onClick={placeOrder} disabled={!canPay} className="btn-gold mt-4 w-full">
          {submitting
            ? paymentMethod === "card"
              ? "Redirecting to payment…"
              : "Processing…"
            : !profileComplete
              ? "Complete profile to continue"
              : !steamLinked
              ? "Link Steam to continue"
              : !agreed
                ? "Agree to terms to continue"
                : paymentMethod === "wallet" && !canUseBalance
                  ? "Buy tokens to continue"
                  : paymentMethod === "card"
                    ? `Pay with Card · ${format(totalMinor)}`
                    : `Pay with tokens · ${formatTokens(totalMinor)}`}
        </button>
        <p className="mt-3 text-center text-[11px] text-sage">✦ Secure payment · Delivered to Steam via trade offer</p>
      </aside>
    </div>
  );
}

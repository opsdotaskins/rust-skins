import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { isProfileComplete } from "@/lib/profile";
import { getUserOrders, getUserTransactions } from "@/lib/orders";
import { Tokens } from "@/components/Price";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

export default async function DashboardHome({
  searchParams,
}: {
  searchParams: Promise<{ welcome?: string }>;
}) {
  const user = (await getCurrentUser())!;
  const { welcome } = await searchParams;
  const profileComplete = isProfileComplete(user);
  const [orders, txns] = await Promise.all([
    getUserOrders(user.id),
    getUserTransactions(user.id),
  ]);

  const spentMinor = txns
    .filter((t) => t.type === "purchase")
    .reduce((s, t) => s + Math.abs(t.amountMinor), 0);
  const recentOrders = orders.slice(0, 4);

  return (
    <div className="space-y-6">
      {welcome === "steam" && (
        <p className="rounded-md border border-profit/30 bg-profit/10 px-4 py-2 text-sm text-profit">
          Signed in with Steam{user.steamName ? ` as ${user.steamName}` : ""}. Your rust-skins.com account is ready.
        </p>
      )}
      {!profileComplete && (
        <section className="corner-brackets flex flex-col gap-4 rounded-xl border border-gold/25 bg-card p-5 shadow-glow-soft sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-parchment">Complete your profile to start buying</h2>
            <p className="text-sm text-sage">
              Add your email, name, date of birth and address — we need them for payments, receipts and Steam trades.
            </p>
          </div>
          <Link href="/dashboard/profile" className="btn-gold shrink-0 text-sm">Complete profile</Link>
        </section>
      )}
      {!(user.steamId && user.steamTradeToken) && (
        <section className="corner-brackets flex flex-col gap-4 rounded-xl border border-gold/25 bg-card p-5 shadow-glow-soft sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-parchment">
              {user.steamId ? "Add your Steam trade URL" : "Link your Steam account"}
            </h2>
            <p className="text-sm text-sage">
              We deliver every skin by Steam trade offer, so link Steam and save your trade URL before checkout.
            </p>
          </div>
          {user.steamId ? (
            <Link href="/dashboard/steam" className="btn-gold shrink-0 text-sm">Add trade URL</Link>
          ) : (
            <a href="/api/steam/login" className="btn-gold shrink-0 text-sm">Sign in through Steam</a>
          )}
        </section>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="corner-brackets rounded-xl border border-gold/25 bg-card p-5 shadow-glow-soft">
          <p className="engraved text-[10px] text-sage">HIGHLAND TOKENS</p>
          <Tokens minor={user.balanceMinor} className="mt-1 block text-2xl text-gold" />
          <Link href="/dashboard/wallet" className="btn-gold mt-3 w-full text-sm">Buy tokens</Link>
        </div>
        <div className="rounded-xl border border-hairline bg-card p-5">
          <p className="engraved text-[10px] text-sage">Total orders</p>
          <p className="mt-1 font-mono text-2xl text-parchment">{orders.length}</p>
          <Link href="/dashboard/orders" className="mt-3 inline-block text-sm text-teal hover:text-gold">View activity →</Link>
        </div>
        <div className="rounded-xl border border-hairline bg-card p-5">
          <p className="engraved text-[10px] text-sage">Lifetime spend</p>
          <Tokens minor={spentMinor} className="mt-1 block text-2xl text-parchment" />
          <Link href="/catalog" className="mt-3 inline-block text-sm text-teal hover:text-gold">Browse the vault →</Link>
        </div>
      </div>

      <section className="card-surface p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-parchment">Recent orders</h2>
          <Link href="/dashboard/orders" className="text-sm text-teal hover:text-gold">See all</Link>
        </div>
        {recentOrders.length === 0 ? (
          <div className="rounded-lg border border-dashed border-hairline p-8 text-center">
            <p className="text-sage">No orders yet.</p>
            <Link href="/catalog" className="btn-gold mt-4">Explore relics</Link>
          </div>
        ) : (
          <ul className="divide-y divide-hairline">
            {recentOrders.map((o) => (
              <li key={o.id} className="flex items-center justify-between py-3">
                <div>
                  <Link href={`/order/${o.reference}`} className="font-mono text-sm text-parchment hover:text-gold">
                    {o.reference}
                  </Link>
                  <p className="text-xs text-sage">
                    {new Date(o.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                    {" · "}
                    <span className="capitalize text-teal">{o.status}</span>
                  </p>
                </div>
                <Tokens minor={o.totalMinor} className="text-gold" />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card-surface p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-parchment">Account details</h2>
          <Link href="/dashboard/profile" className="text-sm text-teal hover:text-gold">
            {profileComplete ? "Edit" : "Complete"}
          </Link>
        </div>
        <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          <Field label="Name" value={[user.firstName, user.lastName].filter(Boolean).join(" ")} />
          <Field label="Email" value={user.email ?? ""} />
          <Field label="Phone" value={user.phone ?? ""} />
          <Field
            label="Address"
            value={[user.street, user.city, user.postalCode, user.country].filter(Boolean).join(", ")}
          />
          {user.steamName && <Field label="Steam" value={user.steamName} />}
        </dl>
      </section>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="engraved text-[9px] text-sage">{label}</dt>
      <dd className="mt-0.5 text-parchment">{value || <span className="text-sage">Not set</span>}</dd>
    </div>
  );
}

import { NextResponse } from "next/server";
import { and, eq, ne } from "drizzle-orm";
import { db, schema, ensureDb } from "@/lib/db";
import { getCurrentUser, createSession } from "@/lib/auth";
import { ensureSteamOnlyAccountsSupported } from "@/lib/profile";
import { verifyCallback, getPlayerSummary, steamCallbackUrl } from "@/lib/steam";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const user = await getCurrentUser();

  const steamId = await verifyCallback(url.searchParams, steamCallbackUrl(url.origin));
  if (!steamId) {
    const dest = user ? "/dashboard/steam?steam=error" : "/login?steam=error";
    return NextResponse.redirect(new URL(dest, url.origin));
  }

  const profile = await getPlayerSummary(steamId);
  const steamName = profile?.personaName ?? null;
  const steamAvatar = profile?.avatar ?? null;

  await ensureDb();

  // ── Linking mode: attach this SteamID to the signed-in user. ──
  if (user) {
    const [taken] = await db
      .select({
        id: schema.users.id,
        email: schema.users.email,
        balanceMinor: schema.users.balanceMinor,
      })
      .from(schema.users)
      .where(and(eq(schema.users.steamId, steamId), ne(schema.users.id, user.id)))
      .limit(1);
    if (taken) {
      // A bare account auto-created by an earlier "Sign in with Steam" (no
      // email, no money, no orders) is folded into the signed-in account.
      // Anything with real data stays protected.
      const [hasOrder] = await db
        .select({ id: schema.orders.id })
        .from(schema.orders)
        .where(eq(schema.orders.userId, taken.id))
        .limit(1);
      const [hasTxn] = await db
        .select({ id: schema.transactions.id })
        .from(schema.transactions)
        .where(eq(schema.transactions.userId, taken.id))
        .limit(1);
      const isBareSteamAccount = !taken.email && taken.balanceMinor === 0 && !hasOrder && !hasTxn;
      if (!isBareSteamAccount) {
        return NextResponse.redirect(new URL("/dashboard/steam?steam=taken", url.origin));
      }
      await db.delete(schema.users).where(eq(schema.users.id, taken.id));
    }
    await db
      .update(schema.users)
      .set({ steamId, steamName, steamAvatar })
      .where(eq(schema.users.id, user.id));
    return NextResponse.redirect(new URL("/dashboard/steam?steam=linked", url.origin));
  }

  // ── Sign-in mode: log in the account this SteamID is linked to. ──
  const [owner] = await db
    .select({ id: schema.users.id, email: schema.users.email })
    .from(schema.users)
    .where(eq(schema.users.steamId, steamId))
    .limit(1);
  if (owner) {
    if (profile) {
      await db
        .update(schema.users)
        .set({ steamName, steamAvatar })
        .where(eq(schema.users.id, owner.id));
    }
    await createSession({ userId: owner.id, email: owner.email });
    return NextResponse.redirect(new URL("/dashboard", url.origin));
  }

  // New SteamID: create the account straight away from the Steam identity.
  // Email, name and address are asked for later, before the first purchase.
  await ensureSteamOnlyAccountsSupported();
  const [created] = await db
    .insert(schema.users)
    .values({ steamId, steamName, steamAvatar })
    .returning({ id: schema.users.id });
  await createSession({ userId: created.id, email: null });
  return NextResponse.redirect(new URL("/dashboard?welcome=steam", url.origin));
}

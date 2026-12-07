import { NextResponse } from "next/server";
import { and, eq, ne } from "drizzle-orm";
import { db, schema, ensureDb } from "@/lib/db";
import { getCurrentUser, createSession, hashPassword } from "@/lib/auth";
import { profileSchema } from "@/lib/validation";
import { ensureSteamOnlyAccountsSupported } from "@/lib/profile";

export const runtime = "nodejs";

/** Save the buyer profile (email, name, phone, date of birth, address). */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the highlighted fields", fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }
  const data = parsed.data;
  const email = data.email.trim().toLowerCase();

  await ensureDb();
  await ensureSteamOnlyAccountsSupported();

  const [taken] = await db
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(and(eq(schema.users.email, email), ne(schema.users.id, user.id)))
    .limit(1);
  if (taken) {
    return NextResponse.json(
      {
        error:
          "This email already belongs to another account. Log in with that email and link your Steam account from the Steam account page.",
        fields: { email: ["Email already registered"] },
      },
      { status: 409 }
    );
  }

  const setPassword = data.password && !user.passwordHash ? await hashPassword(data.password) : undefined;
  const emailChanged = email !== user.email;

  await db
    .update(schema.users)
    .set({
      email,
      firstName: data.firstName.trim(),
      lastName: data.lastName.trim(),
      phone: data.phone.trim(),
      dateOfBirth: data.dateOfBirth,
      street: data.street.trim(),
      city: data.city.trim(),
      country: data.country,
      postalCode: data.postalCode.trim(),
      ...(emailChanged ? { emailVerified: false } : {}),
      ...(setPassword ? { passwordHash: setPassword } : {}),
    })
    .where(eq(schema.users.id, user.id));

  if (emailChanged) await createSession({ userId: user.id, email });
  return NextResponse.json({ ok: true });
}

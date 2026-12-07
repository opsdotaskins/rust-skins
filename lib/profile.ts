import "server-only";
import { sql } from "drizzle-orm";
import { db, ensureDb, schema } from "./db";

type User = typeof schema.users.$inferSelect;

/** Profile fields a buyer must fill in before paying (card or tokens). */
const REQUIRED = [
  "email",
  "firstName",
  "lastName",
  "phone",
  "dateOfBirth",
  "street",
  "city",
  "country",
  "postalCode",
] as const;

export type CompleteUser = User & { [K in (typeof REQUIRED)[number]]: string };

/**
 * Accounts created by "Sign in with Steam" start with only the Steam identity.
 * Payments, invoices and receipts need the buyer's email, name and address, so
 * buying is blocked until the profile is complete. Email is not verified.
 */
export function isProfileComplete(u: User): u is CompleteUser {
  return REQUIRED.every((k) => typeof u[k] === "string" && (u[k] as string).trim() !== "");
}

/** Name to greet the user with: first name, else Steam persona. */
export function displayName(u: Pick<User, "firstName" | "steamName">): string {
  return u.firstName || u.steamName || "there";
}

let columnsEnsured = false;

/** Same as drizzle/0003_steam_only_accounts.sql (kept inline so it ships in the serverless bundle). */
const NULLABLE_COLUMNS = [
  "email",
  "password_hash",
  "first_name",
  "last_name",
  "phone",
  "date_of_birth",
  "street",
  "city",
  "country",
  "postal_code",
] as const;

/**
 * Production migrations are applied by hand; this makes sure the users table
 * allows Steam-only rows (drizzle/0003_steam_only_accounts.sql) before the
 * first one is inserted. Idempotent: DROP NOT NULL on a nullable column is a no-op.
 */
export async function ensureSteamOnlyAccountsSupported(): Promise<void> {
  if (columnsEnsured) return;
  await ensureDb();
  if (process.env.DATABASE_URL) {
    for (const col of NULLABLE_COLUMNS) {
      await db.execute(sql.raw(`ALTER TABLE "users" ALTER COLUMN "${col}" DROP NOT NULL`));
    }
  }
  columnsEnsured = true;
}

/** Customer block for PDF invoices/receipts (buyers always have a complete profile). */
export function invoiceCustomer(
  u: Pick<User, "firstName" | "lastName" | "email" | "street" | "city" | "country" | "postalCode" | "steamName">
) {
  return {
    name: [u.firstName, u.lastName].filter(Boolean).join(" ") || u.steamName || "Customer",
    email: u.email ?? "",
    address: [u.street, u.city, [u.country, u.postalCode].filter(Boolean).join(" ")].filter(Boolean).join(", "),
  };
}

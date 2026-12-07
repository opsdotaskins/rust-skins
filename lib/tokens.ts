/**
 * HIGHLAND TOKENS — the store's internal purchase credit.
 *
 * Customers no longer hold EUR/USD/GBP on the site: a top-up *buys tokens*
 * through the calculator, and tokens are what the account holds and what is
 * spent on skins. Every skin also carries a token price.
 *
 * Fixed rate: 100 HT = 1 USD (1 HT = 1 US cent). Because base prices and
 * `users.balance_minor` are stored in USD cents, one minor unit equals exactly
 * one token — no data migration is needed and token amounts are always whole.
 *
 * Naming: deliberately "tokens", never "coin", so the credit is not mistaken
 * for a cryptocurrency.
 */

export const TOKEN = {
  name: "HIGHLAND TOKENS",
  singular: "HIGHLAND TOKEN",
  symbol: "HT",
  /** Tokens per 1 USD. */
  perUsd: 100,
} as const;

/** Base (USD) minor units → whole tokens. 1 cent = 1 HT. */
export function minorToTokens(baseMinor: number | null | undefined): number {
  return Number.isFinite(baseMinor as number) ? Math.round(baseMinor as number) : 0;
}

/** "2,500 HT" */
export function formatTokens(baseMinor: number | null | undefined): string {
  return `${new Intl.NumberFormat("en-GB").format(minorToTokens(baseMinor))} ${TOKEN.symbol}`;
}

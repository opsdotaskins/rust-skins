"use client";
import { useCurrency } from "./providers";
import { formatTokens } from "@/lib/tokens";

export function Price({
  gbpMinor,
  className = "",
}: {
  gbpMinor: number | null | undefined;
  className?: string;
}) {
  const { format } = useCurrency();
  return <span className={`font-mono ${className}`}>{format(gbpMinor)}</span>;
}

/** Amount in HIGHLAND TOKENS (balance, top-ups, token prices). */
export function Tokens({
  minor,
  className = "",
}: {
  minor: number | null | undefined;
  className?: string;
}) {
  return <span className={`font-mono ${className}`}>{formatTokens(minor)}</span>;
}

export function PriceWithOld({
  priceMinor,
  oldPriceMinor,
  showTokens = false,
  tokensClassName = "text-[11px]",
}: {
  priceMinor: number;
  oldPriceMinor?: number | null;
  /** Also show the skin's price in HIGHLAND TOKENS underneath. */
  showTokens?: boolean;
  tokensClassName?: string;
}) {
  const { format } = useCurrency();
  return (
    <span className="flex flex-col">
      <span className="flex items-baseline gap-2">
        <span className="font-mono text-gold">{format(priceMinor)}</span>
        {oldPriceMinor ? (
          <span className="font-mono text-xs text-sage line-through">
            {format(oldPriceMinor)}
          </span>
        ) : null}
      </span>
      {showTokens && (
        <span className={`font-mono leading-tight text-teal ${tokensClassName}`}>
          {formatTokens(priceMinor)}
        </span>
      )}
    </span>
  );
}

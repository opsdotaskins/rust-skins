import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "HIGHLAND TOKENS Policy",
  description: "How HIGHLAND TOKENS work on rust-skins.com — buying tokens, spending them on skins and refunding unused tokens.",
  alternates: { canonical: "/legal/balance" },
};

export default function BalancePage() {
  return <LegalPage slug="balance" />;
}

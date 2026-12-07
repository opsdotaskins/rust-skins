import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { isProfileComplete } from "@/lib/profile";
import { ProfileForm } from "@/components/dashboard/ProfileForm";

export const metadata: Metadata = {
  title: "Profile",
  robots: { index: false, follow: false },
};

/** Only same-site paths are allowed as a post-save destination. */
function safeNext(v?: string) {
  return v && v.startsWith("/") && !v.startsWith("//") ? v : undefined;
}

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  // The dashboard layout already redirects signed-out visitors to /login.
  const user = (await getCurrentUser())!;
  const { next } = await searchParams;
  const complete = isProfileComplete(user);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-lg font-semibold text-parchment">Your profile</h2>
        <p className="text-sm text-sage">
          {complete
            ? "These details appear on your receipts and invoices."
            : "Add your email and details to buy skins and HIGHLAND TOKENS. We need them for payments, receipts and invoices."}
        </p>
      </div>
      <ProfileForm
        initial={{
          email: user.email ?? "",
          firstName: user.firstName ?? "",
          lastName: user.lastName ?? "",
          phone: user.phone ?? "",
          dateOfBirth: user.dateOfBirth ?? "",
          street: user.street ?? "",
          city: user.city ?? "",
          country: user.country ?? "United Kingdom",
          postalCode: user.postalCode ?? "",
        }}
        canSetPassword={!user.passwordHash}
        next={safeNext(next)}
      />
    </div>
  );
}

import { Show, UserButton } from "@clerk/nextjs";
import Link from "next/link";

export function AuthNav() {
  return (
    <div className="flex items-center gap-4 text-sm font-semibold">
      <Show when="signed-out">
        <Link href="/sign-in" className="py-1 hover:text-sky">
          Marketplace sign in
        </Link>
        <Link href="/sign-up" className="rounded-auk-sm border border-sky px-3 py-1 hover:bg-ink-2">
          Join the marketplace
        </Link>
      </Show>
      <Show when="signed-in">
        <Link href="/dashboard" className="py-1 hover:text-sky">
          Dashboard
        </Link>
        <UserButton />
      </Show>
    </div>
  );
}

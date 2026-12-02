import { currentUser, type User } from "@clerk/nextjs/server";
import { getDb } from "@/db";
import { users } from "@/db/schema";

export function isPlatformAdmin(user: User | null) {
  return user?.publicMetadata.role === "admin";
}

// Lazy upsert of the signed-in user. Call from protected pages and actions.
export async function syncUser() {
  const user = await currentUser();
  if (!user) return null;

  const email = user.primaryEmailAddress?.emailAddress;
  if (email) {
    const values = { email, name: user.fullName };
    await getDb()
      .insert(users)
      .values({ clerkUserId: user.id, ...values })
      .onConflictDoUpdate({ target: users.clerkUserId, set: { ...values, updatedAt: new Date() } });
  }
  return user;
}

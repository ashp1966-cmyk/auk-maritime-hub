// The signed-in person for the next call.
export const who = { userId: "", orgId: "", orgRole: "org:admin", role: "buyer", platformAdmin: false };

export const auth = Object.assign(async () => ({ ...who }), { protect: async () => ({ ...who }) });

export const currentUser = async () => ({
  id: who.userId,
  fullName: "zz test",
  publicMetadata: who.platformAdmin ? { role: "admin" } : {},
  primaryEmailAddress: { emailAddress: "zz@example.com" },
});

// Every organisation has one admin and one member.
export const clerkClient = async () => ({
  organizations: {
    getOrganization: async () => ({ name: `zz test ${who.orgId}`, publicMetadata: { role: who.role } }),
    getOrganizationMembershipList: async ({ organizationId }: { organizationId: string }) => ({
      data: ["admin", "member"].map((role) => ({
        role: `org:${role}`,
        publicUserData: { userId: `${organizationId}.${role}` },
      })),
    }),
  },
  users: {
    getUserList: async ({ userId }: { userId: string[] }) => ({
      data: userId.map((id) => ({ primaryEmailAddress: { emailAddress: `${id}@example.com` } })),
    }),
  },
});

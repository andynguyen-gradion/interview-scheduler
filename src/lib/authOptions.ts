import type { NextAuthOptions, Session } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "./prisma";

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  session: { strategy: "database" },
  callbacks: {
    async session({ session, user }): Promise<Session> {
      if (session.user) {
        (session.user as { id?: string }).id = user.id;
      }
      return session;
    },
    async signIn({ user, account, profile, email, credentials }) {
      // Ensure org exists for new users using email domain
      const u = await prisma.user.findUnique({ where: { id: user.id } });
      if (!u) return true;
      if (!u.orgId && u.email) {
        const domain = u.email.split("@")[1]?.toLowerCase();
        if (domain) {
          const org = await prisma.organization.upsert({
            where: { domain: domain },
            update: {},
            create: { name: domain, domain },
          });
          await prisma.user.update({ where: { id: u.id }, data: { orgId: org.id, role: "recruiter" } });
        }
      }
      return true;
    },
  },
  pages: {},
};



import NextAuth, { AuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { ensureLocalOwner, LOCAL_ACCOUNT_EMAIL } from "./accounts";

const prisma = new PrismaClient();

export const authOptions: AuthOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "text" },
        password: { label: "Password", type: "password" },
        autoLocal: { label: "AutoLocal", type: "text" },
      },
      async authorize(credentials) {
        // 首次/无会话：自动本机主账号（不校验密码）
        if (credentials?.autoLocal === "1") {
          const user = await ensureLocalOwner();
          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            dailyQuota: user.dailyQuota,
          };
        }

        if (!credentials?.email || !credentials?.password) return null;
        const user = await prisma.user.findUnique({ where: { email: credentials.email } });
        if (!user) return null;
        const isValid = await bcrypt.compare(credentials.password, user.password);
        if (!isValid) return null;
        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          dailyQuota: user.dailyQuota,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role?: string }).role;
        token.dailyQuota = (user as { dailyQuota?: number }).dailyQuota;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as { id?: string }).id = token.id as string;
        (session.user as { role?: string }).role = token.role as string;
        (session.user as { dailyQuota?: number }).dailyQuota = token.dailyQuota as number;
      }
      return session;
    },
  },
  pages: { signIn: "/login" },
  session: { strategy: "jwt" },
  secret: process.env.NEXTAUTH_SECRET,
};

export const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };

export { LOCAL_ACCOUNT_EMAIL };

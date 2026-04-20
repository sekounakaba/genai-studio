import { NextAuthConfig } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GitHubProvider from "next-auth/providers/github";
import GoogleProvider from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "./prisma";
import bcrypt from "bcryptjs";

// ─── NextAuth Configuration ─────────────────────────────────────────────
// Multi-provider authentication with email/password, GitHub, and Google.
// JWT-based sessions with refresh token rotation.
// © 2024 Sekouna KABA - DataSphere Innovation

export const authConfig: NextAuthConfig = {
  // Prisma adapter for database sessions
  adapter: PrismaAdapter(prisma),

  // Session strategy: JWT for API, database for web
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
    updateAge: 24 * 60 * 60, // Update session every 24h
  },

  // JWT configuration
  jwt: {
    maxAge: 30 * 24 * 60 * 60,
  },

  pages: {
    signIn: "/auth/signin",
    signOut: "/auth/signout",
    error: "/auth/error",
    verifyRequest: "/auth/verify",
    newUser: "/onboarding",
  },

  providers: [
    // ─── Email/Password Provider ──────────────────────────────────────
    CredentialsProvider({
      id: "credentials",
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Email et mot de passe requis");
        }

        const user = await prisma.user.findUnique({
          where: { email: credentials.email as string },
        });

        if (!user || !user.passwordHash) {
          throw new Error("Email ou mot de passe incorrect");
        }

        const isValidPassword = await bcrypt.compare(
          credentials.password as string,
          user.passwordHash
        );

        if (!isValidPassword) {
          throw new Error("Email ou mot de passe incorrect");
        }

        if (!user.emailVerified) {
          throw new Error("Veuillez verifier votre email avant de vous connecter");
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.avatar,
        };
      },
    }),

    // ─── GitHub Provider ──────────────────────────────────────────────
    GitHubProvider({
      clientId: process.env.GITHUB_ID || "",
      clientSecret: process.env.GITHUB_SECRET || "",
      allowDangerousEmailAccountLinking: true,
      profile(profile) {
        return {
          id: profile.id.toString(),
          name: profile.name || profile.login,
          email: profile.email,
          image: profile.avatar_url,
        };
      },
    }),

    // ─── Google Provider ──────────────────────────────────────────────
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
      allowDangerousEmailAccountLinking: true,
    }),
  ],

  callbacks: {
    // JWT callback - enrich token with user data
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.role = (user as any).role || "MEMBER";
      }

      // Handle session update
      if (trigger === "update" && session) {
        token = { ...token, ...session };
      }

      // Fetch fresh user data periodically
      if (token.email) {
        const dbUser = await prisma.user.findUnique({
          where: { email: token.email as string },
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
            role: true,
            organizationId: true,
            subscription: {
              select: { tier: true, status: true },
            },
          },
        });

        if (dbUser) {
          token.id = dbUser.id;
          token.role = dbUser.role;
          token.organizationId = dbUser.organizationId;
          token.subscription = dbUser.subscription;
          token.picture = dbUser.avatar;
        }
      }

      return token;
    },

    // Session callback - expose token data to client
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id;
        (session.user as any).role = token.role;
        (session.user as any).organizationId = token.organizationId;
        (session.user as any).subscription = token.subscription;
      }
      return session;
    },

    // Sign-in callback
    async signIn({ user, account, profile }) {
      // Allow all OAuth providers
      if (account?.provider === "github" || account?.provider === "google") {
        return true;
      }

      // For credentials, authorization is already handled
      return true;
    },

    // Redirect callback
    async redirect({ url, baseUrl }) {
      // Allow relative URLs
      if (url.startsWith("/")) return `${baseUrl}${url}`;
      // Allow same-origin URLs
      if (new URL(url).origin === baseUrl) return url;
      return baseUrl;
    },
  },

  events: {
    async signIn({ user }) {
      // Log sign-in event
      console.log(`[Auth] User signed in: ${user.email}`);
    },
    async signOut({ token }) {
      console.log(`[Auth] User signed out: ${token.email}`);
    },
    async createUser({ user }) {
      // Assign Free tier to new users
      console.log(`[Auth] New user created: ${user.email}`);
    },
  },

  secret: process.env.NEXTAUTH_SECRET,
  debug: process.env.NODE_ENV === "development",
};

// ─── Auth Options Export ────────────────────────────────────────────────

export const authOptions = {
  ...authConfig,
  secret: process.env.NEXTAUTH_SECRET,
};

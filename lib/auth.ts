import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";

/**
 * Liste blanche des logins GitHub autorisés à se connecter.
 * Définie dans .env.local : ALLOWED_LOGINS=cllx000,autrelogin
 * Comparaison insensible à la casse.
 */
const allowedLogins = (process.env.ALLOWED_LOGINS ?? "")
  .split(",")
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    GitHub({
      clientId: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
    }),
  ],
  pages: {
    signIn: "/login",
  },
  session: { strategy: "jwt" },
  secret: process.env.NEXTAUTH_SECRET,
  // App auto-hébergée derrière un proxy (Railway) → on fait confiance à l'hôte.
  trustHost: true,
  callbacks: {
    async signIn({ account, profile }) {
      // Seule la connexion GitHub existe, et seulement pour les logins autorisés.
      if (account?.provider !== "github") return false;
      if (allowedLogins.length === 0) return false;
      const login = String(profile?.login ?? "").toLowerCase();
      return allowedLogins.includes(login);
    },
    async jwt({ token, profile }) {
      if (profile?.login) {
        token.login = profile.login as string;
        token.picture = (profile.avatar_url as string) ?? token.picture;
      }
      return token;
    },
    async session({ session, token }) {
      if (token.login && session.user) {
        session.user.login = token.login as string;
      }
      return session;
    },
  },
});

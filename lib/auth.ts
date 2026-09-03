import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
import Credentials from "next-auth/providers/credentials";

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
    // Accès de secours (toi seul) si l'OAuth GitHub tombe. Optionnel :
    // actif uniquement si ADMIN_EMAIL et ADMIN_PASSWORD sont renseignés.
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Mot de passe", type: "password" },
      },
      async authorize(credentials) {
        const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
        if (!ADMIN_EMAIL || !ADMIN_PASSWORD || !credentials) return null;
        if (
          credentials.email === ADMIN_EMAIL &&
          credentials.password === ADMIN_PASSWORD
        ) {
          return { id: "admin", name: "Admin", email: ADMIN_EMAIL };
        }
        return null;
      },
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
      // L'accès de secours est déjà validé dans authorize().
      if (account?.provider === "credentials") return true;

      if (account?.provider === "github") {
        if (allowedLogins.length === 0) return false;
        const login = String(profile?.login ?? "").toLowerCase();
        return allowedLogins.includes(login);
      }

      return false;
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

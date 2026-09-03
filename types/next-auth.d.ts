import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      /** Login GitHub (ex. "cllx000"), présent pour les connexions via GitHub */
      login?: string;
    } & DefaultSession["user"];
  }

  interface Profile {
    login?: string;
    avatar_url?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    login?: string;
  }
}

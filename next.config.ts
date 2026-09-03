import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Fixe la racine du projet : évite que Turbopack remonte sur le
  // package-lock.json parasite de C:\Users\pierr\
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;

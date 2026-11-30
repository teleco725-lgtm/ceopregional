import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // standalone solo para deployment local; Vercel no lo necesita
  output: process.env.VERCEL ? undefined : "standalone",
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
};

export default nextConfig;

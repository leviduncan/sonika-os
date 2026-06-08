import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Ensure the persona/context markdown is bundled into the serverless functions
  // that read it at runtime (the AI routes) — otherwise fs.readFile 404s on Vercel.
  outputFileTracingIncludes: {
    "/api/brief": ["./personas/**", "./context/**"],
  },
};

export default nextConfig;

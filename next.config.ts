import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  output: "standalone",
  // Dev HMR / asset requests from either hostname should be accepted.
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
}

export default nextConfig

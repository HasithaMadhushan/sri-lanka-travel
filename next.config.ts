import type { NextConfig } from "next";
import { stagingEnabled } from "./src/lib/preview";

const nextConfig: NextConfig = {
  devIndicators: false,
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  images: {
    qualities: [65, 75],
    remotePatterns: process.env.CLOUDINARY_CLOUD_NAME ? [{ protocol: "https", hostname: "res.cloudinary.com", pathname: `/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/**` }] : [],
  },
  async headers() {
    const headers = [{
      source: "/quotes/:path*",
      headers: [{ key: "Referrer-Policy", value: "no-referrer" }],
    }];
    if (stagingEnabled()) headers.push({
      source: "/:path*",
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    });
    return headers;
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

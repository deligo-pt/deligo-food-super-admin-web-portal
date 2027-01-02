import type { NextConfig } from "next";

const browserEnv = {
  API_BASE_URL: process.env.API_BASE_URL,
  SOCKET_URL: process.env.SOCKET_URL,
  GOOGLE_MAPS_API_KEY: process.env.GOOGLE_MAPS_API_KEY,
  GOOGLE_MAP_ID: process.env.GOOGLE_MAP_ID,
  FIREBASE_API_KEY: process.env.FIREBASE_API_KEY,
  FIREBASE_AUTH_DOMAIN: process.env.FIREBASE_AUTH_DOMAIN,
  FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID,
  FIREBASE_STORAGE_BUCKET: process.env.FIREBASE_STORAGE_BUCKET,
  FIREBASE_MESSAGING_SENDER_ID: process.env.FIREBASE_MESSAGING_SENDER_ID,
  FIREBASE_APP_ID: process.env.FIREBASE_APP_ID,
  FIREBASE_VAPID_KEY: process.env.FIREBASE_VAPID_KEY,
};

// Without it the panel would be built against localhost and go live broken.
if (!browserEnv.API_BASE_URL) {
  throw new Error("API_BASE_URL is not set.");
}

const nextConfig: NextConfig = {
  // Next copies these into the client bundle at build time: the browser needs
  // them, and their names have no NEXT_PUBLIC_ prefix. They are all public, so
  // never add a secret (JWT, DeepL, email password) here.
  env: browserEnv,
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "storage-test.deligo.pt",
        pathname: "/**",
      },
      // add production storage too when you have it, e.g.:
      {
        protocol: "https",
        hostname: "storage-deligo-food.deligo.pt",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "i.ibb.co",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
      // {
      //   protocol: "https",
      //   hostname: "**",
      // },

    ],
    // remotePatterns: [
    //   {
    //     protocol: "https",
    //     hostname: "**",
    //   },
    // ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "20mb",
    },
  },
};

export default nextConfig;

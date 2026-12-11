import type { NextConfig } from "next";

/**
 * Network allow-list for the browser.
 *
 * connect-src 'self' blocks MediaPipe's built-in usage logging (a POST to
 * odml.pa.googleapis.com every 60 s with no opt-out), so the try-on makes no
 * third-party requests. It is applied site-wide because a client-side
 * navigation to /tryon keeps the CSP of the page it started from.
 *
 * Add Paystack, analytics, etc. here when they arrive.
 */
const contentSecurityPolicy = ["connect-src 'self'"].join("; ");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Dev only. Next blocks dev resources for unknown hostnames, and the page then
  // never hydrates (buttons do nothing). Allow the LAN and ngrok tunnels, which
  // are how phones reach the dev server over HTTPS.
  allowedDevOrigins: [
    "192.168.*.*",
    "10.*.*.*",
    "172.*.*.*",
    "*.ngrok-free.dev",
    "*.ngrok-free.app",
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          // Only our own pages may ask for the camera; no mic or location.
          {
            key: "Permissions-Policy",
            value: "camera=(self), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;

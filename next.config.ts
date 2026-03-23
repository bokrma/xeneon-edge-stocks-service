import type { NextConfig } from "next";

const embedFrameAncestors = process.env.EMBED_ALLOWED_FRAME_ANCESTORS?.trim() || "*";

function buildCsp(frameAncestors: string) {
  return [
    "default-src 'self'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "style-src 'self' 'unsafe-inline'",
    "script-src 'self' 'unsafe-inline'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    `frame-ancestors ${frameAncestors}`,
  ].join("; ");
}

const sharedHeaders = [
  {
    key: "Referrer-Policy",
    value: "no-referrer",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/",
        headers: [
          ...sharedHeaders,
          {
            key: "Content-Security-Policy",
            value: buildCsp("'none'"),
          },
        ],
      },
      {
        source: "/admin/:path*",
        headers: [
          ...sharedHeaders,
          {
            key: "Content-Security-Policy",
            value: buildCsp("'none'"),
          },
        ],
      },
      {
        source: "/display/:path*",
        headers: [
          ...sharedHeaders,
          {
            key: "Content-Security-Policy",
            value: buildCsp("'none'"),
          },
        ],
      },
      {
        source: "/embed",
        headers: [
          ...sharedHeaders,
          {
            key: "Content-Security-Policy",
            value: buildCsp(embedFrameAncestors),
          },
        ],
      },
      {
        source: "/embed/:path*",
        headers: [
          ...sharedHeaders,
          {
            key: "Content-Security-Policy",
            value: buildCsp(embedFrameAncestors),
          },
        ],
      },
      {
        source: "/api/:path*",
        headers: sharedHeaders,
      },
    ];
  },
};

export default nextConfig;

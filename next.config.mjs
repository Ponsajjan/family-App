import withPWAInit from "@ducanh2912/next-pwa";

const withPWA = withPWAInit({
  dest: "public",
  cacheOnFrontEndNav: true,
  aggressiveFrontEndNavCaching: true,
  cacheStartUrl: true,
  dynamicStartUrl: true,
  reloadOnOnline: true,
  swcMinify: true,
  disable: false, // Enabled even in development so testing offline works
  workboxOptions: {
    disableDevLogs: true,
    runtimeCaching: [
      {
        // Auth, version-check and push-setup responses must never come from
        // the cache. The generic /api/ rule below falls back to the last
        // cached response after 3s; for these that meant stale session
        // answers, and a cached /api/auth/versionCheck/* answer could wrongly
        // report "unchanged" (or a stale "mismatch") about on-screen data.
        // Pages already keep their cached data when a version check fails,
        // so offline viewing is unaffected. First match wins, so these rules
        // must stay before the generic /api/ rule.
        urlPattern: ({ url }) =>
          url.pathname.startsWith("/api/auth/") ||
          url.pathname.startsWith("/api/notifications/"),
        handler: "NetworkOnly",
      },
      {
        // Account list: always wait for the network (no timeout, so a slow
        // server can't make it fall back to a stale list after adding or
        // switching a login), but still fall back to the last cached list
        // when the request fails outright (connected but no internet).
        urlPattern: ({ url }) => url.pathname === "/api/terms",
        handler: "NetworkFirst",
        options: {
          cacheName: "terms",
          expiration: {
            maxEntries: 1,
          },
        },
      },
      {
        // Announcements: wait for the network (no timeout), so a slow
        // connection can't make the daily popup read a stale cached list that
        // predates a newly accepted announcement. Falls back to the last
        // cached list only when the request fails outright (offline).
        urlPattern: ({ url }) => url.pathname === "/api/announcements",
        handler: "NetworkFirst",
        options: {
          cacheName: "announcements",
          expiration: {
            maxEntries: 1,
          },
        },
      },
      {
        urlPattern: ({ url }) => url.pathname.startsWith("/api/"),
        handler: "NetworkFirst",
        options: {
          cacheName: "apis",
          networkTimeoutSeconds: 3,
          expiration: {
            maxEntries: 50,
          },
        },
      },
      {
        urlPattern: ({ request }) => request.mode === "navigate",
        handler: "NetworkFirst",
        options: {
          cacheName: "pages",
          networkTimeoutSeconds: 3,
          expiration: {
            maxEntries: 50,
          },
        },
      },
    ],
  },
  fallbacks: {
    document: "/~offline",
  },
});

const nextConfig = {
  output: "standalone",
  turbopack: {},
  allowedDevOrigins: ['192.168.43.100', '192.168.43.100:3000', 'localhost:3000', '192.168.43.239:3000'],
  env: {
    RELOAD_FOR_PRISMA: "v2"
  }
};

export default withPWA(nextConfig);

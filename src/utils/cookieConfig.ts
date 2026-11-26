// Shared lifetimes for the client-readable account-list cookies, so every
// place that writes them (client components and API routes) agrees. Values
// are in seconds, as expected by both cookies-next `maxAge` and
// `cookie.serialize`.

/** `authId` — JSON string[] of every family account remembered on this device. */
export const AUTH_ID_COOKIE_MAX_AGE = 180 * 24 * 60 * 60; // 180 days

/** `selectedAuthId` — JSON string[] of the accounts currently toggled on. */
export const SELECTED_AUTH_ID_COOKIE_MAX_AGE = 90 * 24 * 60 * 60; // 90 days

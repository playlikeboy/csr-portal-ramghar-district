/** Set by src/proxy.ts on workspace pages, so a sign-in redirect can remember the page that was asked for. */
export const REQUEST_PATH_HEADER = 'x-request-path';

/**
 * A path on this site that is safe to redirect to, or null. `//host` and `/\host` would leave the site,
 * and so would the same with a tab or line break inside, because browsers drop those.
 */
export function safePath(path: string | null | undefined): string | null {
  return path && /^\/(?![/\\])[^\t\n\r]*$/.test(path) ? path : null;
}

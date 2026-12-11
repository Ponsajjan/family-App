export const OFFLINE_MESSAGE = "No internet connection. Retry when you are back online";

export const globalFetcher = async (url: string) => {

  let res: Response;
  try {
    res = await fetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      throw new Error(OFFLINE_MESSAGE);
    }
    throw err;
  }

  if (res.status === 401) {
    throw new Error("Unauthorized");
  }

  // API routes only ever return JSON. An HTML response, whatever its status,
  // came from something between the app and the API — e.g. a reverse
  // proxy/host error page (502/503) while the server is down, or a
  // misconfigured host rewriting the path to an HTML page with 200. Treat it
  // as unreachable instead of letting res.json() fail with a parse error.
  // (Not the service worker: its offline page is only used for page loads.)
  const contentType = res.headers.get('content-type');
  if (contentType && contentType.includes('text/html')) {
    throw new Error(OFFLINE_MESSAGE);
  }

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      throw new Error(OFFLINE_MESSAGE);
    }
    throw new Error(errorData.error || "Failed to fetch data");
  }

  const json = await res.json();
  return json;
};

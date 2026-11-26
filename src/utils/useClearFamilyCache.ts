import { useCallback } from 'react';
import { useSWRConfig } from 'swr';

// SWR cache key prefixes holding data scoped to the active family session.
const FAMILY_SCOPED_PREFIXES = [
    '/api/calendar/',
    '/api/tree',
    '/api/relatives',
    '/api/moderator',
    '/api/terms',
];

// useSWRInfinite stores its pages under keys prefixed with '$inf$'.
const INFINITE_PREFIX = '$inf$';

const isFamilyScopedKey = (key: string) => {
    const path = key.startsWith(INFINITE_PREFIX) ? key.substring(INFINITE_PREFIX.length) : key;
    return FAMILY_SCOPED_PREFIXES.some(prefix => path.startsWith(prefix));
};

/**
 * Returns a function that drops every family-scoped SWR cache entry (including
 * useSWRInfinite '$inf$' entries) without revalidating, so the next render
 * fetches data for whichever family session is now active.
 */
export const useClearFamilyCache = () => {
    const { cache, mutate } = useSWRConfig();

    return useCallback(() => {
        Array.from(cache.keys()).forEach(key => {
            if (typeof key === 'string' && isFamilyScopedKey(key)) {
                mutate(key, undefined, { revalidate: false });
            }
        });
    }, [cache, mutate]);
};

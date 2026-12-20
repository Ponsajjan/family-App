"use client";

import { useCallback } from "react";
import { useDispatch } from "react-redux";
import { useSWRConfig } from "swr";
import { globalFetcher } from "@/utils/globalFetcher";
import { updateAccountIssues, moderatorStatsFetchStarted, moderatorStatsFetchEnded } from "@/store/slices/termsSlice";

export const MODERATOR_STATS_URL = "/api/moderator";

// Module-level so it's shared across every component using the hook.
let latestRequestId = 0;

/**
 * Re-fetches the moderator pending stats from the server and syncs them to:
 *  - the SWR cache for `/api/moderator` (moderator page "Verify Members/Changes (n)" counts)
 *  - Redux `updateAccountIssues` (side nav notification dot + account switch popup)
 *
 * Call after any action that changes pending stats (verify/unverify/delete member,
 * approve/reject change, accept/reject announcement).
 */
export function useRefreshModeratorStats() {
    const { mutate } = useSWRConfig();
    const dispatch = useDispatch();

    return useCallback(async () => {
        const requestId = ++latestRequestId;
        dispatch(moderatorStatsFetchStarted());
        try {
            const data = await mutate(MODERATOR_STATS_URL, globalFetcher(MODERATOR_STATS_URL), {
                revalidate: false,
            });
            // A newer refresh was started while this one was in flight — drop stale result.
            if (requestId !== latestRequestId) return;
            if (data) {
                dispatch(updateAccountIssues({
                    hasChanges: (data.unverifiedMembers + data.pendingRequests + (data.pendingAnnouncements ?? 0)) > 0,
                    anyOtherAccountHasIssues: data.anyOtherAccountHasIssues,
                }));
            }
        } catch (err) {
            console.error("[Moderator] Failed to refresh pending stats:", err);
        } finally {
            dispatch(moderatorStatsFetchEnded());
        }
    }, [mutate, dispatch]);
}

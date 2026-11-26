import { CloseIcon, Logout } from '@/utils/Icons';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { setCookie, deleteCookie } from 'cookies-next';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/Toast';
import { useClearFamilyCache } from '@/utils/useClearFamilyCache';
import { AUTH_ID_COOKIE_MAX_AGE, SELECTED_AUTH_ID_COOKIE_MAX_AGE } from '@/utils/cookieConfig';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '@/store';
import { setAccounts, setCurrentAuthId, setMainMemberName, setModeratorGroups, setChoosePopupAccounts, setIsModerator, resetTerms } from '@/store/slices/termsSlice';
import { appFetch } from "@/utils/appFetch";
import { unsubscribeFamilyFromPushNotifications, unsubscribeDeviceFromAllFamilies } from "@/utils/notificationUtils";

function LogoutList({ showLogout, handleSidePanelToggle }: { showLogout: boolean, handleSidePanelToggle: (value: boolean) => void }) {
    const dispatch = useDispatch<AppDispatch>();
    const { accounts, currentAuthId, moderatorGroups } = useSelector((state: RootState) => state.terms);
    const [loggingOut, setLoggingOut] = useState<boolean>(false);
    const router = useRouter();
    const { storeLoginValues } = useAuth();
    const toast = useToast();
    const clearFamilyCache = useClearFamilyCache();
    // Synchronous in-flight guard (state updates are async, so a fast
    // double-click could otherwise start two removals / switchLogin calls).
    const removingRef = useRef(false);
    const [removing, setRemoving] = useState<boolean>(false);

    const handleRemoveAccount = async (accountToRemove: string) => {
        if (removingRef.current || loggingOut) return;
        removingRef.current = true;
        setRemoving(true);
        try {
            const removed = await removeAccount(accountToRemove);
            if (removed) {
                // The family has now actually left the account list, so stop
                // this device from receiving its push notifications too —
                // otherwise the server-side subscription row would keep
                // sending them with no UI left to turn it off. Done only after
                // a successful removal so a failed switch doesn't leave the
                // account listed but silently unsubscribed. Non-blocking.
                unsubscribeFamilyFromPushNotifications(accountToRemove).catch(() => {});
            }
        } finally {
            removingRef.current = false;
            setRemoving(false);
        }
    };

    // Returns true once the account has been removed from the list.
    const removeAccount = async (accountToRemove: string): Promise<boolean> => {
        // Track whether we fell back to a current: false account (needed for cookie update below)
        let fallbackAccount: typeof accounts[number] | undefined;

        // If removing the currently logged-in account
        if (accountToRemove === currentAuthId) {
            // 1. Try to find another account that is currently toggled ON (current: true)
            const nextAccount = accounts.find(acc => acc.current && String(acc.authId) !== String(accountToRemove));

            // 2. If none, fall back to any account that is toggled OFF (current: false)
            fallbackAccount = !nextAccount
                ? accounts.find(acc => !acc.current && String(acc.authId) !== String(accountToRemove))
                : undefined;

            const switchTo = nextAccount ?? fallbackAccount;

            if (switchTo) {
                try {
                    const response = await appFetch("/api/auth/switchLogin", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ account: switchTo.authId }),
                    });
                    const data = await response.json();
                    if (data.success) {
                        storeLoginValues(data.userType, data.authId);
                        dispatch(setCurrentAuthId(data.authId));
                        dispatch(setMainMemberName(data.mainMemberName || 'Account'));
                        dispatch(setIsModerator(data.userType === "Moderator"));
                        clearFamilyCache();
                    } else {
                        toast?.show(data.error || "Failed to switch account automatically", "error", 3000);
                        return false;
                    }
                } catch (err) {
                    console.error("Auto-switch error:", err);
                    toast?.show("Could not switch account, so it wasn't removed. Please try again.", "error", 3000);
                    return false;
                }
            } else {
                // No accounts left to switch to — full logout (which itself
                // unsubscribes every family on this device).
                await logout();
                return false;
            }
        }

        // Build the base list: if we switched to a fallback (current: false) account,
        // reflect its new current: true state before removing the outgoing account.
        const baseAccounts = fallbackAccount
            ? accounts.map(acc =>
                String(acc.authId) === String(fallbackAccount.authId)
                    ? { ...acc, current: true }
                    : acc
            )
            : accounts;

        const updatedAccounts = baseAccounts.filter(account => account.authId !== accountToRemove);
        dispatch(setAccounts(updatedAccounts));

        // Update the cookies
        if (updatedAccounts.length === 0) {
            deleteCookie('authId', { path: '/' });
            deleteCookie('selectedAuthId', { path: '/' });
            dispatch(setChoosePopupAccounts([]));
        } else {
            // Update authId cookie
            const authIdsOnly = updatedAccounts.map(account => account.authId);
            setCookie('authId', JSON.stringify(authIdsOnly), { maxAge: AUTH_ID_COOKIE_MAX_AGE, path: '/' });

            // Update selectedAuthId cookie (only those that are still 'current')
            const selectedAuthIds = updatedAccounts.filter(acc => acc.current).map(acc => acc.authId);
            setCookie('selectedAuthId', JSON.stringify(selectedAuthIds), { maxAge: SELECTED_AUTH_ID_COOKIE_MAX_AGE, path: '/' });
            // Mirror exactly what went into the cookie
            dispatch(setChoosePopupAccounts(
                updatedAccounts
                    .filter(acc => acc.current)
                    .map(acc => ({ authId: acc.authId, name: acc.mainMemberRef }))
            ));
            // Update local state directly instead of another fetch
            const accountToRemoveObj = accounts.find(acc => acc.authId === accountToRemove);
            const familyIdToRemove = accountToRemoveObj?.familyId;
            const isFamilyStillPresent = updatedAccounts.some(acc => acc.familyId === familyIdToRemove);

            if (!isFamilyStillPresent && familyIdToRemove) {
                const updatedGroups = moderatorGroups.filter(g => g.id !== familyIdToRemove);
                dispatch(setModeratorGroups(updatedGroups));
            }

            clearFamilyCache();
        }
        return true;
    };

    const logout = async () => {
        try {
            if (loggingOut) {
                return;
            }
            setLoggingOut(true);
            // Stop push notifications for every family on this device while
            // the session token is still valid. Bounded and never throws, so
            // it can't block the logout itself.
            await unsubscribeDeviceFromAllFamilies();
            const response = await appFetch('/api/logout', { method: 'GET' });
            if (response.ok) {
                clearFamilyCache();
                router.push('/login');
                dispatch(resetTerms());
            } else {
                console.error("Logout failed");
            }
        } catch (error) {
            console.error("Error logging out:", error);
        } finally {
            setLoggingOut(false);
        }
    };

    if (!showLogout) return null;

    return (
        <>
            <div className='sticky top-0 z-20 bg-main_background px-4 h-12 font-semibold border-b border-border_color text-text_color flex items-center justify-between'>
                <div>{loggingOut ? "Logging out..." : "Accounts"}</div>
                <div onClick={() => handleSidePanelToggle(false)} className='border border-border_color rounded-md cursor-pointer'>
                    <CloseIcon />
                </div>
            </div>

            {/* Current Account Section */}
            <div className='p-4 pb-3 border-b border-dashed w-full'>
                <div onClick={logout} className={`flex items-center justify-between transform transition-all duration-200 px-3 min-h-[2.8125rem] bg-field_color text-text_color border border-border_color rounded-md cursor-pointer`}>
                    <div className="flex flex-col">
                        <div className="font-semibold">Logout</div>
                    </div>
                    <span className='hover:text-accent_color' title="Logout">
                        <Logout />
                    </span>
                </div>
            </div>

            {/* Other Accounts Section */}
            <div className='px-4 pt-2 pb-4'>
                {accounts.map((account) => (
                    <div key={account.authId} className='py-0.5 md:py-1 w-full'>
                        <div className={`flex items-center justify-between transform transition-all duration-200 px-3 min-h-[2.5rem] bg-field_color text-text_color border border-l-4 border-border_color rounded-md`}>
                            <div>{account.mainMemberRef}</div>
                            {accounts.length > 1 && <span
                                onClick={() => handleRemoveAccount(account.authId)}
                                aria-disabled={removing}
                                className={`hover:text-accent_color border-l border-border_color pl-3 ${removing ? 'opacity-50 cursor-wait' : 'cursor-pointer'}`}
                                title="Remove from list"
                            >
                                <CloseIcon />
                            </span>}
                        </div>
                    </div>
                ))}
            </div>
        </>
    );
}

export default LogoutList;

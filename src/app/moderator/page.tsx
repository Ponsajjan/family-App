'use client'

import { useState, useEffect } from 'react'
import useSWR, { useSWRConfig } from 'swr';
import Topnav from "@/components/Topnav"
import { ButtonOutline, LinkButtonOutline } from "../../components/Button"
import { useToast } from '@/components/Toast'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { NextArrow, SwitchMainAccount, Spinner } from '@/utils/Icons'
import { ChoosePopup } from '@/components/ChoosePopup'
import { useDispatch, useSelector } from 'react-redux'
import { AppDispatch, RootState } from '@/store'
import { setIsModerator, setCurrentAuthId, setAccounts, updateAccountIssues } from '@/store/slices/termsSlice';
import Link from 'next/link';
import { appFetch } from "@/utils/appFetch";

export default function ModeratorDashboard() {
    const toast = useToast();
    const [updatingChart, setUpdatingChart] = useState(false);
    const [disabledButtons, setDisabledButtons] = useState(false);
    const [showChoosePopup, setShowChoosePopup] = useState(false);
    const { logout, storeLoginValues } = useAuth();
    const router = useRouter();
    const dispatch = useDispatch<AppDispatch>();
    const { mainMemberName, chooseAccountPopup, isModerator, accounts, anyOtherAccountHasIssues, currentAuthId, switchingAccount, moderatorStatsFetching } = useSelector((state: RootState) => state.terms);

    const url = '/api/moderator';
    const { data, isLoading, isValidating, mutate } = useSWR(url);

    // Show ".." whenever stats are being (re)fetched — by this page's SWR or by a
    // verify action's refresh (useRefreshModeratorStats). Only the latter pulses the side nav dot.
    const statsFetching = isLoading || isValidating || moderatorStatsFetching > 0;

    useEffect(() => {
        // Only check version if data is present on mount (from SWR cache)
        if (data?._version) {
            const checkVersion = async () => {
                const currentVersion = JSON.stringify(data._version);
                try {
                    const res = await appFetch(`/api/auth/versionCheck/moderator?version=${encodeURIComponent(currentVersion)}`);
                    if (res.ok) {
                        const result = await res.json();
                        if (result.mismatch) {
                            console.log(`[VersionCheck] Stale data detected for ${url}. Updating...`);
                            const { clearPWACaches } = await import("@/utils/pwaCache");
                            await clearPWACaches();
                            await mutate(result.data, false);
                        }
                    }
                } catch (err) {
                    console.error("[Moderator] Version check failed:", err);
                }
            };
            checkVersion();
        }
    }, [mutate]);

    const { mutate: globalMutate } = useSWRConfig();
    // Effect for Toasts based on chartStatus and sync notification status with Redux
    useEffect(() => {
        if (data) {
            if (isModerator) {
                if (data.chartStatus === 'building') {
                    toast?.show('Chart build is currently in progress...', 'info', 5000);
                } else if (data.chartStatus === 'failed') {
                    toast?.show('Previous chart build failed. You can retry.', 'warning', 5000);
                } else if (data.chartStatus === 'timeout') {
                    toast?.show('Previous build timed out. You can retry.', 'warning', 5000);
                }
            }

            const hasChanges = (data.unverifiedMembers + data.pendingRequests + (data.pendingAnnouncements ?? 0)) > 0;
            dispatch(updateAccountIssues({
                hasChanges,
                anyOtherAccountHasIssues: data.anyOtherAccountHasIssues
            }));
        }
    }, [data, toast, dispatch, isModerator]);

    const handleUpdateRelationsChart = async () => {
        if (!isModerator) {
            setDisabledButtons(true);
            router.push('/moderator/login');
            toast?.show("Unauthorized access. Please login.", "error", 5000);
            return;
        }
        setUpdatingChart(true)
        try {
            const res = await appFetch('/api/moderator/update_chart', {
                method: 'POST',
            })

            if (res.status === 401) {
                logout()
                return
            }

            if (res.status === 403) {
                setDisabledButtons(true);
                router.push('/moderator/login');
                toast?.show("Unauthorized access. Please login.", "error", 5000);
                return;
            }
            const data = await res.json()

            if (res.ok) {
                toast?.show(data.message, 'success', 5000)
                globalMutate('/api/tree', undefined, { revalidate: false });
                mutate(); // Refresh the counts and status

                // Display conflict warnings if any circular relationships were detected
                if (data.conflicts && data.conflicts.length > 0) {
                    console.warn('Circular relationship conflicts detected:', data.conflicts)

                    data.conflicts.forEach((conflict: any, index: number) => {
                        // Show warning toast for each conflict with a delay
                        setTimeout(() => {
                            toast?.show(
                                `⚠️ Circular relationship: "${conflict.parentMemberName}" (ID: ${conflict.parentMemberId}) → "${conflict.childMemberName}" (ID: ${conflict.childMemberId})`,
                                'warning',
                                8000
                            )
                        }, (index + 1) * 500) // Stagger warnings by 500ms
                    })
                }
            } else if (res.status === 409) {
                // Build already in progress
                toast?.show(data.error || "Build already in progress", 'warning', 5000)
                mutate(); // Refresh status to reflect building
            } else {
                toast?.show(data.error || "Failed to update chart", 'error', 5000)
            }
        } catch (error: any) {
            toast?.show(
                error.message || "An error occurred while updating the chart",
                'error',
                5000
            )
        } finally {
            setUpdatingChart(false)
        }
    }

    const handleModeratorLogout = async () => {
        if (isLoading) return;

        try {
            const response = await appFetch('/api/auth/moderator_logout', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
            });

            if (!response.ok) {
                throw new Error('Failed to logout from moderator');
            }

            if (response.status === 403) {
                router.push('/moderator/login');
                return;
            }

            const data = await response.json();
            if (data.success) {
                await storeLoginValues(data.userType, data.authId, data.oldAuthId);
                dispatch(setIsModerator(false));
                dispatch(setCurrentAuthId(data.authId));
                // Swap old moderator authId → new member authId in the accounts list
                dispatch(setAccounts(
                    accounts.map(acc =>
                        String(acc.authId) === String(data.oldAuthId)
                            ? { ...acc, authId: data.authId }
                            : acc
                    )
                ));
                toast?.show(data.message || 'Logout successfully', 'success', 5000);
            } else {
                toast?.show(data.error || 'Logout failed', 'error', 5000);
            }
        } catch (error: any) {
            toast?.show(error.message || 'Failed to logout from moderator', 'error', 5000);
        }
    };

    return (
        <>
            <Topnav>
                <div className="ml-auto mr-0 w-fit block">
                    {isModerator ? (
                        <button onClick={handleModeratorLogout} disabled={switchingAccount} className={`${isLoading ? 'opacity-60 cursor-wait' : 'cursor-pointer'} disabled:opacity-60 disabled:cursor-not-allowed group flex items-center text-sm text-text_color`}>
                            Logout as Moderator
                            <span className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1 group-active:translate-x-1.5">
                                <NextArrow />
                            </span>
                        </button>
                    ) : (
                        <Link
                            href="/moderator/login"
                            aria-disabled={switchingAccount}
                            onClick={(e) => { if (switchingAccount) e.preventDefault(); }}
                            className={`group flex items-center text-sm text-text_color ${switchingAccount ? 'opacity-60 pointer-events-none cursor-not-allowed' : ''}`}
                        >
                            Switch to Moderator
                            <span className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1 group-active:translate-x-1.5">
                                <NextArrow />
                            </span>
                        </Link>
                    )}
                </div>
            </Topnav>
            <div className="w-full flex flex-col px-4 py-10 max-w-3xl mx-auto">
                <div className="relative flex items-center gap-2 h-10 mb-2">
                    {chooseAccountPopup.length > 1 &&
                        <>
                            <div className="text-text_color/60 z-10 bg-main_background md:text-sm text-xs whitespace-nowrap px-1.5 mx-4 max-w-80 text-ellipsis overflow-clip">{mainMemberName} Family</div>
                            <div className="ml-auto mr-0 z-10 bg-main_background px-1.5">
                                <button
                                    type="button"
                                    onClick={() => setShowChoosePopup(true)}
                                    aria-label={switchingAccount ? "Switching account" : "Switch family account"}
                                    disabled={switchingAccount}
                                    className='border border-border_color flex items-center justify-between rounded-full p-1 cursor-pointer md:hover:bg-field_hover transition-colors relative bg-field_color text-inherit focus:outline-none disabled:cursor-not-allowed'
                                >
                                    {switchingAccount ? <Spinner className="w-6 h-6" /> : <SwitchMainAccount aria-hidden="true" />}
                                    {anyOtherAccountHasIssues && (
                                        <span className="absolute -bottom-0.5 right-0 flex h-2.5 w-2.5" aria-label="Other accounts have pending items">
                                            <span className="inline-flex h-full w-full rounded-full bg-black" aria-hidden="true"></span>
                                        </span>
                                    )}
                                </button>
                            </div>
                            <span className="absolute text-text_color/60 w-full border-b border-border_color border-dashed" />
                        </>}
                </div>
                <LinkButtonOutline
                    linkto={`moderator/verify_members`}
                    className="w-full mb-4"
                    buttonText={`Verify Members (${statsFetching ? '..' : data?.unverifiedMembers ?? '..'})`}
                    disabled={disabledButtons || switchingAccount}
                />
                <LinkButtonOutline
                    linkto={`moderator/verify_changes`}
                    className="w-full mb-4"
                    buttonText={`Verify Changes (${statsFetching ? '..' : data?.pendingRequests ?? '..'})`}
                    disabled={disabledButtons || switchingAccount}
                />
                <LinkButtonOutline
                    linkto={`moderator/announcements`}
                    className="w-full mb-4"
                    buttonText={`Announcements (${statsFetching ? '..' : data?.pendingAnnouncements ?? '..'})`}
                    disabled={disabledButtons || switchingAccount}
                />
                <ButtonOutline
                    className="w-full mb-4"
                    buttonText={
                        data?.chartStatus === 'building'
                            ? "Building in progress..."
                            : updatingChart
                                ? "Updating..."
                                : "Update Relations Chart"
                    }
                    onClick={handleUpdateRelationsChart}
                    disabled={updatingChart || data?.chartStatus === 'building' || disabledButtons || switchingAccount}
                />
            </div>

            {showChoosePopup && (
                <ChoosePopup
                    setShowPopup={setShowChoosePopup}
                    onSwitchSuccess={() => mutate()}
                    showWarning={true}
                />
            )}
        </>
    )
}

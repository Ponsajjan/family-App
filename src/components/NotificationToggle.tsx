'use client';

import { useEffect, useState } from 'react';
import ToggleSwitch from './ToggleSwitch';
import { Spinner } from '@/utils/Icons';
import { useToast } from './Toast';
import {
    getPushNotificationStatus,
    subscribeToPushNotifications,
    unsubscribeFromPushNotifications,
    type PushNotificationStatus,
} from '@/utils/notificationUtils';

// iPhone/iPad only support web push for the app installed to the Home Screen
// (iOS/iPadOS 16.4+); in a Safari tab PushManager doesn't exist. iPadOS
// reports itself as a Mac, so it's recognised by touch support.
const isIosBrowserTab = () => {
    if (typeof window === 'undefined') return false;
    const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent)
        || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);
    const isInstalled = window.matchMedia?.('(display-mode: standalone)').matches
        || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    return isIos && !isInstalled;
};

export default function NotificationToggle() {
    const toast = useToast();
    const [status, setStatus] = useState<PushNotificationStatus | 'loading'>('loading');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        getPushNotificationStatus().then(setStatus);
    }, []);

    const handleToggle = async () => {
        if (busy || status === 'loading' || status === 'unsupported') return;

        if (status === 'denied') {
            toast?.show('Notifications are blocked for this site. Enable them in your browser settings to turn this on.', 'warning', 4000);
            return;
        }

        setBusy(true);
        try {
            if (status === 'subscribed') {
                const ok = await unsubscribeFromPushNotifications();
                if (ok) {
                    setStatus('unsubscribed');
                } else {
                    setStatus(await getPushNotificationStatus());
                    toast?.show('Could not turn off notifications. Please try again.', 'error', 3000);
                }
            } else {
                const ok = await subscribeToPushNotifications();
                if (ok) {
                    setStatus('subscribed');
                } else {
                    setStatus(await getPushNotificationStatus());
                    toast?.show('Could not enable notifications. Please try again.', 'error', 3000);
                }
            }
        } finally {
            setBusy(false);
        }
    };

    if (status === 'unsupported') {
        if (!isIosBrowserTab()) return null;
        return (
            <div className="bg-field_color shadow-md border border-border_color rounded-lg p-4 mb-4">
                <h2 className="text-xl flex items-center font-medium md:font-semibold">
                    Event Notifications
                </h2>
                <p className="mt-2 opacity-65 text-sm">
                    To get notifications for birthdays and remembrances on iPhone or iPad, tap the Share button in Safari, choose &quot;Add to Home Screen&quot;, then open the app from the new icon and turn notifications on here.
                </p>
            </div>
        );
    }

    return (
        <div className="bg-field_color shadow-md border border-border_color rounded-lg p-4 mb-4">
            <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl flex items-center font-medium md:font-semibold">
                    Event Notifications
                </h2>
                {busy || status === 'loading' ? (
                    // Same footprint as the switch (w-6 + mx-4) so the row doesn't shift.
                    <span role="status" aria-label="Loading notification setting" className="mx-4 w-6 h-4 flex items-center justify-center fade-in-soft">
                        <Spinner className="w-4 h-4" />
                    </span>
                ) : (
                    <ToggleSwitch
                        isActive={status === 'subscribed'}
                        onChange={handleToggle}
                        label="Toggle event notifications"
                        className="fade-in-soft"
                    />
                )}
            </div>
            <p className="mt-2 opacity-65 text-sm">
                Receive push notifications for birthdays and remembrances on their respective dates, for every account logged in on this device.
            </p>
        </div>
    );
}

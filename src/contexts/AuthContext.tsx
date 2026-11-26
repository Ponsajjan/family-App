'use client';

import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import { resetTerms } from '@/store/slices/termsSlice';
import { AUTH_ID_COOKIE_MAX_AGE, SELECTED_AUTH_ID_COOKIE_MAX_AGE } from '@/utils/cookieConfig';
import { getCookie, deleteCookie, setCookie } from 'cookies-next';
import { useRouter, usePathname } from 'next/navigation';
import { subscribeToPushNotifications, unsubscribeDeviceFromAllFamilies } from '@/utils/notificationUtils';

interface AuthContextType {
  storeLoginValues: (access: string, authId: string, oldAuthId?: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isInitialized, setIsInitialized] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useDispatch();
  const loggingOutRef = useRef(false);

  useEffect(() => {
    // Initialize auth state on mount. The session `token` cookie is httpOnly
    // (not readable here), so ask the server to verify and, if close to
    // expiry, renew it. `access` is the readable companion cookie that tells
    // us a session is likely present.
    if (getCookie('access')) {
      fetch('/api/auth/refresh', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
    }
    setIsInitialized(true);

  }, []);

  const storeLoginValues = (newAccess: string, authId: string, oldAuthId?: string) => {
    // The session `token` (httpOnly) and `access` cookies are set by the
    // server on the login / switch response itself — nothing to store here.

    // Admin (always the super-admin env-password fallback here — see
    // src/app/login/actions.ts) isn't a family: it has no real Auth row, no
    // members/events, and shouldn't occupy a slot in the multi-family
    // account-switcher list. Redirect immediately, before any of the
    // family-login bookkeeping below.
    if (newAccess === 'Admin') {
      router.push('/admin');
      return;
    }

    // The `token` cookie (set by the server) now carries this family's authId. If the
    // device already has notification permission granted (opted in for some
    // family previously — via the account switcher, the "add login" panel,
    // or logging a second family in from the normal login form all land
    // here), silently register this family's push subscription too, so a
    // device that's used for several families keeps receiving all of them
    // instead of only whichever one was last explicitly toggled on.
    if (typeof window !== 'undefined' && window.Notification?.permission === 'granted') {
      subscribeToPushNotifications().catch(() => {});
    }

    // Get existing logged accounts from cookies-next
    const existingAccountsCookie = getCookie('authId');
    const existingSelectedAuthIdCookie = getCookie('selectedAuthId');
    let selectedAuthId: string[] = [];
    let accounts: string[] = [];

    if (existingAccountsCookie) {
      try {
        const decodedValue = typeof existingAccountsCookie === 'string'
          ? existingAccountsCookie
          : JSON.stringify(existingAccountsCookie);

        accounts = JSON.parse(decodedValue);
        if (!Array.isArray(accounts)) {
          accounts = [String(accounts)];
        }
      } catch (e) {
        console.error("Error parsing logged accounts cookie", e);
        accounts = [];
      }
    }

    if (existingSelectedAuthIdCookie) {
      try {
        const decodedValue = typeof existingSelectedAuthIdCookie === 'string'
          ? existingSelectedAuthIdCookie
          : JSON.stringify(existingSelectedAuthIdCookie);

        selectedAuthId = JSON.parse(decodedValue);
        if (!Array.isArray(selectedAuthId)) {
          selectedAuthId = [String(selectedAuthId)];
        }
      } catch (e) {
        console.error("Error parsing selected authId cookie", e);
        selectedAuthId = [];
      }
    }

    if (oldAuthId) {
      const oldIndex = accounts.indexOf(oldAuthId);
      if (oldIndex !== -1) {
        accounts[oldIndex] = authId; // Replace specific ID
        selectedAuthId[oldIndex] = authId;
      } else if (!accounts.includes(authId)) {
        accounts.push(authId); // Add if not found and new one not there
        selectedAuthId.push(authId);
      }
    } else {
      // Add new account if it doesn't exist
      if (!accounts.includes(authId)) {
        accounts.push(authId);
      }
    }

    // Update the cookie using setCookie
    setCookie('authId', JSON.stringify(accounts), { maxAge: AUTH_ID_COOKIE_MAX_AGE, path: '/' });
    setCookie('selectedAuthId', JSON.stringify(selectedAuthId), { maxAge: SELECTED_AUTH_ID_COOKIE_MAX_AGE, path: '/' });

    if (pathname === '/login') {
      router.push('/terms');
    }
    if (pathname === '/moderator/login' && newAccess === 'Moderator') {
      router.push('/moderator');
    }
  };

  const logout = () => {
    // Several failing requests can trigger logout at once (e.g. 401s).
    if (loggingOutRef.current) return;
    loggingOutRef.current = true;

    void (async () => {
      try {
        // Stop push notifications for every family on this device before
        // the token goes away (the unsubscribe route needs it). Bounded and
        // never throws, so it can't block or fail the logout.
        await unsubscribeDeviceFromAllFamilies();
      } finally {
        // The session cookie is httpOnly, so only the server can clear it.
        await fetch('/api/logout', { method: 'GET', credentials: 'same-origin' }).catch(() => {});
        deleteCookie('access');
        dispatch(resetTerms());
        router.push('/login');
        loggingOutRef.current = false;
      }
    })();
  };

  // const isAuthenticated = Boolean(getCookie('token'));

  const contextValue: AuthContextType = {
    storeLoginValues,
    logout,
  };

  // Wait until auth state is initialized before rendering children
  if (!isInitialized) {
    return null;
  }

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
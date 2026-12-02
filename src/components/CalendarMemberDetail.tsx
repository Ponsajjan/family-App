'use client'
import useSWR, { useSWRConfig } from 'swr';
import MemberDetails from './MemberDetails';
import { appFetch } from '@/utils/appFetch';
import { useEffect } from 'react';


export default function CalendarMemberDetail({ memberId }: any) {
  const url = memberId ? `/api/relatives/${memberId}` : null;
  const {
    data: swrResult,
    error,
    isLoading: loadingDetails,
  } = useSWR(url);
  // Global mutate with an explicit key: the bound `mutate` from useSWR always writes to the
  // *current* key, so a late version-check response would overwrite another member's cache.
  const { mutate: globalMutate } = useSWRConfig();

  useEffect(() => {
    // Only check version if data is present at the moment memberId changes (from SWR cache)
    if (swrResult?._version && memberId) {
      const checkedUrl = url;
      const checkMemberVersion = async () => {
        const currentVersion = JSON.stringify(swrResult._version);

        try {
          const res = await appFetch(`/api/auth/versionCheck/member?memberId=${memberId}&version=${encodeURIComponent(currentVersion)}`);
          if (res.ok) {
            const result = await res.json();
            if (result.mismatch && checkedUrl) {
              console.log(`[VersionCheck] Stale details detected for member ${memberId}. Updating...`);
              const { clearPWACaches } = await import("@/utils/pwaCache");
              await clearPWACaches();
              await globalMutate(checkedUrl, result.data, false);
            }
          }
        } catch (err) {
          console.error("[CalendarMemberDetail] Version check failed:", err);
        }
      };
      checkMemberVersion();
    }
  }, [memberId, url, globalMutate]);




  const data = swrResult?.data;

  return (
    <div className='text-text_color bg-main_background scroll-stable'>
      {error ? (
        <div className='p-6 pr-8'>Error: {error.message || 'Error fetching data'}</div>
      ) : !data && !loadingDetails ? (
        <div className='p-6 loading-text'>No data found</div>
      ) : loadingDetails ? (
        <div className='p-6'>Loading...</div>
      ) : (
        <MemberDetails data={data} />
      )}
    </div>
  );
}
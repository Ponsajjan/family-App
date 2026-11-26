import Container from '@/components/Container';
import { HoldButton } from '@/components/HoldButton';
import Loading from '@/components/Loading';
import { useToast } from '@/components/Toast';
import { useAuth } from '@/contexts/AuthContext';
import { Approved, CloseIcon, NavIconVerified, Rejected, Warning } from '@/utils/Icons';
import { useRouter } from 'next/navigation';
import { useState, useEffect, useRef } from 'react';
import { appFetch } from "@/utils/appFetch";
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '@/store';
import { updateAccountIssues } from '@/store/slices/termsSlice';
import { useSWRConfig } from 'swr';

const ChangeRequestView = ({
  showDetailsFor,
  setShowDetails,
  currentDetailIndex,
  setCurrentDetailIndex,
  setShowDetailsFor,
  setChangeList,
  changeList,
  memberId,
  disableButton,
  setDisableButton
}: any) => {
  const [data, setData] = useState<any | null>(null);
  const [requestStatus, setRequestStatus] = useState<'pending' | 'approved' | 'rejected'>('pending');
  const [actionError, setActionError] = useState<string | null>(null);
  const router = useRouter();
  const toast = useToast();
  const { mutate } = useSWRConfig();
  const { logout } = useAuth();
  const dispatch = useDispatch();
  const { anyOtherAccountHasIssues } = useSelector((state: RootState) => state.terms);

  // Latest props/state, read by the delayed removal so it never acts on values
  // captured at click time.
  const latestRef = useRef({ showDetailsFor, currentDetailIndex, changeList, anyOtherAccountHasIssues });
  useEffect(() => {
    latestRef.current = { showDetailsFor, currentDetailIndex, changeList, anyOtherAccountHasIssues };
  });

  const removalTimerRef = useRef<number | null>(null);
  const [removalPending, setRemovalPending] = useState(false);

  // Remove the handled request (by id) and move to the next one
  const processRequestRemoval = (requestId: number, forMemberId: number) => {
    const { showDetailsFor, currentDetailIndex, changeList, anyOtherAccountHasIssues } = latestRef.current;
    const updatedRequests = (showDetailsFor || []).filter((req: any) => req.id !== requestId);

    setShowDetailsFor(updatedRequests);

    // If no more requests, clean up
    if (updatedRequests.length === 0) {
      const updatedChangeList = changeList.filter((item: any) => item.id !== forMemberId);
      setChangeList(updatedChangeList);
      if (updatedChangeList.length === 0) {
        dispatch(updateAccountIssues({
          hasChanges: false,
          anyOtherAccountHasIssues: anyOtherAccountHasIssues
        }));
      }
      setShowDetails(false);
    }
    // Adjust index if we removed the last item
    else if (currentDetailIndex >= updatedRequests.length) {
      setCurrentDetailIndex(updatedRequests.length - 1);
    }
  };

  // Show the approved/rejected status briefly, then remove the request.
  // Actions and Next/Prev stay disabled until the removal has run.
  const scheduleRequestRemoval = (requestId: number) => {
    const forMemberId = memberId;
    if (removalTimerRef.current !== null) clearTimeout(removalTimerRef.current);
    setRemovalPending(true);
    removalTimerRef.current = window.setTimeout(() => {
      removalTimerRef.current = null;
      processRequestRemoval(requestId, forMemberId);
      setRemovalPending(false);
      setDisableButton(false);
    }, 2000);
  };

  useEffect(() => {
    return () => {
      if (removalTimerRef.current !== null) {
        clearTimeout(removalTimerRef.current);
        removalTimerRef.current = null;
      }
    };
  }, []);


  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentRequestId = showDetailsFor?.[currentDetailIndex]?.id;

  useEffect(() => {
    if (!currentRequestId) return;

    const fetchChangeDetails = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await appFetch(`/api/moderator/verifyChange/${currentRequestId}`);
        if (!res.ok) {
          const errorData = await res.json();
          throw new Error(errorData.error || "Failed to fetch change details");
        }
        const result = await res.json();
        if (result.data) {
          setData(result.data);
          setDisableButton(false);
          setRequestStatus('pending');
        }
      } catch (err: any) {
        console.error("[ChangeRequestView] Fetch failed:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchChangeDetails();
  }, [currentRequestId, setDisableButton]);


  const handleNext = () => {
    if (showDetailsFor && currentDetailIndex < showDetailsFor.length - 1) {
      setCurrentDetailIndex(currentDetailIndex + 1);
    }
  };

  const handlePrevious = () => {
    if (currentDetailIndex > 0) {
      setCurrentDetailIndex(currentDetailIndex - 1);
    }
  };

  const handleApproveChanges = async () => {
    if (removalPending) return;
    let removalScheduled = false;
    try {
      setDisableButton(true);

      const requestId = showDetailsFor[currentDetailIndex]?.id;
      if (!data?.submitData || !requestId) {
        throw new Error("Invalid request data");
      }

      const response = await appFetch(`/api/moderator/verifyChange/${requestId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data.submitData),
      });

      if (response.status === 401) {
        logout()
        return
      }

      if (response.status === 403) {
        router.push('/moderator/login');
        toast?.show("Unauthorized access. Please login.", "error", 5000);
        return;
      }

      const result = await response.json();

      if (!response.ok || result.success === false) {
        // Use the detailed message from your error response
        const errorMessage = result.message || result.error || "Failed to update relationship";
        setActionError(errorMessage);
        toast?.show(errorMessage, "error", 5000);
        return;
      }

      // Success case
      setActionError(null);
      toast?.show(result.message || "Change verification approved", "success", 5000);
      setRequestStatus('approved');
      scheduleRequestRemoval(requestId);
      removalScheduled = true;
      mutate('/api/moderator', undefined, { revalidate: true });

    } catch (error: any) {
      console.error("error", error);
      toast?.show(error.message || "Error handling verification", "error", 5000);
    } finally {
      // On success the buttons stay disabled until the scheduled removal runs.
      if (!removalScheduled) setDisableButton(false);
    }
  };

  const handleRejectChanges = async () => {
    if (removalPending) return;
    let removalScheduled = false;
    try {
      setDisableButton(true);

      const requestId = showDetailsFor[currentDetailIndex]?.id;
      if (!requestId) {
        throw new Error("Invalid request data");
      }

      const response = await appFetch(`/api/moderator/verifyChange/${requestId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        },
      });

      if (response.status === 401) {
        logout()
        return
      }

      if (response.status === 403) {
        router.push('/moderator/login');
        toast?.show("Unauthorized access. Please login.", "error", 5000);
        return;
      }

      if (!response.ok) {
        const errorData = await response.json();
        const errorMessage = errorData.error || "Failed to reject request";
        setActionError(errorMessage);
        throw new Error(errorMessage);
      }

      const result = await response.json();
      toast?.show(result.message || "Change verification rejected", "success", 5000);
      setActionError(null);
      setRequestStatus('rejected');
      mutate('/api/moderator', undefined, { revalidate: true });

      // Show status for 2 second before removing
      scheduleRequestRemoval(requestId);
      removalScheduled = true;

    } catch (error: any) {
      console.error("error", error);
      toast?.show(error.message || "Error handling verification", "error", 5000);
    } finally {
      // On success the buttons stay disabled until the scheduled removal runs.
      if (!removalScheduled) setDisableButton(false);
    }
  };

  if (!showDetailsFor || showDetailsFor.length === 0) return <div className='p-4'>No pending requests</div>;
  if (!data && !loading) return <div className='p-4 loading-text'>No data found</div>;
  if (!currentRequestId) return null;
  return (
    <Container className='text-text_color relative bg-main_background'>
      <div className='p-4 sticky top-0 z-10 bg-main_background border-b border-border_color'>
        <div onClick={() => setShowDetails(false)} className='absolute top-4 right-4 border border-border_color rounded-md cursor-pointer'>
          <CloseIcon />
        </div>

        <div className='flex justify-between items-center'>
          <div className='text-xl font-semibold mb-2 flex gap-2'>
            <span><NavIconVerified /></span>
            <span>Verify Changes</span>
          </div>
          {showDetailsFor?.length > 1 && (
            <div className='flex mr-10'>
              <button
                disabled={loading || disableButton || removalPending || currentDetailIndex === 0}
                className={`block cursor-pointer bg-field_color text-center mx-2 border border-border_color rounded-md min-w-6 min-h-6 ${currentDetailIndex === 0 || loading || disableButton || removalPending
                  ? 'opacity-50 cursor-not-allowed'
                  : ''
                  }`}
                onClick={handlePrevious}
              >{`<`}</button>

              <span>{currentDetailIndex + 1}/{showDetailsFor.length}</span>

              <button
                disabled={loading || disableButton || removalPending || currentDetailIndex === showDetailsFor.length - 1}
                className={`block cursor-pointer bg-field_color text-center mx-2 border border-border_color rounded-md min-w-6 min-h-6 ${currentDetailIndex === showDetailsFor.length - 1 || loading || disableButton || removalPending
                  ? 'opacity-50 cursor-not-allowed'
                  : ''
                  }`}
                onClick={handleNext}
              >{`>`}</button>
            </div>
          )}
        </div>
        {data?.assignDate && <div className="text-sm text-gray-500 italic">Assigned on: {data.assignDate}</div>}
      </div>

      {loading ? (
        <Loading />
      ) : (
        <>
          <div className='relative px-4 pt-2'>
            {data && <div dangerouslySetInnerHTML={{ __html: data.htmlContent }} />}
            {error && <div className='p-4'>Error: {error}</div>}
            {actionError && <div className='bg-field_color text-text_color p-2 border border-border_color border-dashed rounded-md my-4'><span className='inline-block align-bottom pr-1'><Warning /></span>Error: {actionError}</div>}
            <div className='absolute right-4 bottom-0'>
              {requestStatus === 'approved' && <Approved />}
              {requestStatus === 'rejected' && <Rejected />}
            </div>
          </div>
          <div className='px-4 py-6 flex flex-col gap-2'>
            {data?.newChange === false ? (
              <HoldButton
                disabled={disableButton || removalPending || requestStatus !== 'pending'}
                buttonText='Discard change'
                onClick={handleRejectChanges}
                holdDuration={2000}
              />
            ) : (
              <>
                <HoldButton
                  disabled={disableButton || removalPending || requestStatus !== 'pending'}
                  buttonText='Approve changes'
                  onClick={handleApproveChanges}
                />
                <HoldButton
                  disabled={disableButton || removalPending || requestStatus !== 'pending'}
                  type='outline'
                  buttonText='Reject changes'
                  onClick={handleRejectChanges}
                />
              </>
            )}
          </div>
        </>
      )}
    </Container>
  );
};

export default ChangeRequestView;
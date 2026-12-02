import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { appFetch } from "@/utils/appFetch";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface AccountDetail {
  authId: string;
  mainMemberRef: string;
  current: boolean;
  updatedAt?: number;
  familyId: number;
  hasChanges?: boolean;
}

/** Format consumed by ChoosePopup: { authId, name, hasChanges } */
export interface ChoosePopupAccount {
  authId: string;
  name: string | null;
  hasChanges?: boolean;
}

export interface Moderator {
  moderatorName: string;
  moderatorContact: string;
}

export interface ModeratorGroup {
  id: number;
  mainMemberName: string;
  moderators: Moderator[];
}

/** Derives the ChoosePopup list from the full accounts array */
const toChoosePopup = (accounts: AccountDetail[]): ChoosePopupAccount[] =>
  accounts
    .filter(acc => acc.current)
    .map(acc => ({
      authId: acc.authId,
      name: acc.mainMemberRef,
      hasChanges: acc.hasChanges
    }));

// ─── State ───────────────────────────────────────────────────────────────────

export interface TermsState {
  loading: boolean;
  moderatorGroups: ModeratorGroup[];
  mainMemberName: string;
  accounts: AccountDetail[];
  chooseAccountPopup: ChoosePopupAccount[];  // current:true accounts in ChoosePopup format
  currentAuthId: string;
  isModerator: boolean;
  anyOtherAccountHasIssues: boolean;
  anyAccountHasIssues: boolean;
  latestRequestId: string | null;
  // True for the full duration of an account switch, including the
  // background fetchTermsData() refresh that follows it — not just the
  // initial switchLogin round trip. Lives in Redux (not component state)
  // so it still blocks a second switch even if ChoosePopup is closed and
  // reopened (a fresh mount) while the first switch's refresh is pending.
  switchingAccount: boolean;
  // Message from the most recent failed fetchTermsData (null when the last
  // fetch succeeded or none has run yet).
  error: string | null;
  // Number of in-flight moderator stats refreshes from verify actions
  // (useRefreshModeratorStats). A counter rather than a boolean so overlapping
  // refreshes don't clear each other. > 0 → side nav dot pulses, moderator counts show "..".
  moderatorStatsFetching: number;
}

// ─── Thunk ───────────────────────────────────────────────────────────────────

export const fetchTermsData = createAsyncThunk(
  'terms/fetchTermsData',
  async (_, { rejectWithValue }) => {
    try {
      const response = await appFetch(`/api/terms`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });

      if (response.status === 401) return rejectWithValue({ status: 401 });
      if (!response.ok) throw new Error('Network response was not ok');

      const data = await response.json();

      const accounts = data.allAuthDetails as AccountDetail[];

      return {
        mainMemberName: data.mainMemberName,
        moderatorGroups: data.moderatorGroups,
        currentAuthId: data.currentAuthId,
        accounts: accounts,
        isModerator: data.userType === 'Moderator',
      };
    } catch (error: any) {
      if (error && error.status === 401) return rejectWithValue({ status: 401 });
      return rejectWithValue({ message: error.message || 'Failed to fetch page data' });
    }
  }
);

// ─── Slice ───────────────────────────────────────────────────────────────────

const initialState: TermsState = {
  loading: true,
  moderatorGroups: [],
  mainMemberName: '',
  accounts: [],
  chooseAccountPopup: [],
  currentAuthId: '',
  isModerator: false,
  anyOtherAccountHasIssues: false,
  anyAccountHasIssues: false,
  latestRequestId: null,
  switchingAccount: false,
  error: null,
  moderatorStatsFetching: 0,
};

const termsSlice = createSlice({
  name: 'terms',
  initialState,
  reducers: {

    setLoading(state, action: PayloadAction<boolean>) {
      state.loading = action.payload;
    },
    setModeratorGroups(state, action: PayloadAction<ModeratorGroup[]>) {
      state.moderatorGroups = action.payload;
    },
    setMainMemberName(state, action: PayloadAction<string>) {
      state.mainMemberName = action.payload;
    },
    setAccounts(state, action: PayloadAction<AccountDetail[]>) {
      state.accounts = action.payload;
      state.chooseAccountPopup = toChoosePopup(action.payload);
      state.anyOtherAccountHasIssues = action.payload.some(acc => acc.current && String(acc.authId) !== String(state.currentAuthId) && acc.hasChanges);
      state.anyAccountHasIssues = action.payload.some(acc => acc.current && acc.hasChanges);
    },
    setCurrentAuthId(state, action: PayloadAction<string>) {
      state.currentAuthId = action.payload;
      state.latestRequestId = null;
      state.loading = false;
    },
    setIsModerator(state, action: PayloadAction<boolean>) {
      state.isModerator = action.payload;
    },
    setSwitchingAccount(state, action: PayloadAction<boolean>) {
      state.switchingAccount = action.payload;
    },
    setTermsData(state, action: PayloadAction<Partial<TermsState>>) {
      return { ...state, ...action.payload };
    },
    setChoosePopupAccounts(state, action: PayloadAction<ChoosePopupAccount[]>) {
      state.chooseAccountPopup = action.payload;
    },
    // Back to the initial (logged-out) state — dispatched on logout so the
    // next session on this device never sees the previous one's data.
    resetTerms() {
      return initialState;
    },
    moderatorStatsFetchStarted(state) {
      state.moderatorStatsFetching += 1;
    },
    moderatorStatsFetchEnded(state) {
      // Clamp: a fetch may end after resetTerms() zeroed the counter.
      state.moderatorStatsFetching = Math.max(0, state.moderatorStatsFetching - 1);
    },
    updateAccountIssues(state, action: PayloadAction<{ hasChanges: boolean, anyOtherAccountHasIssues: boolean }>) {
      const { hasChanges, anyOtherAccountHasIssues } = action.payload;
      const currentAccount = state.accounts.find(acc => String(acc.authId) === String(state.currentAuthId));
      if (currentAccount) {
        currentAccount.hasChanges = hasChanges;
      }
      state.anyOtherAccountHasIssues = anyOtherAccountHasIssues;
      state.anyAccountHasIssues = hasChanges || anyOtherAccountHasIssues;
      // Refresh the derived list for the popup
      state.chooseAccountPopup = toChoosePopup(state.accounts);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTermsData.pending, (state, action) => {
        state.loading = true;
        // Track the most recently dispatched request so an older, slower
        // call can't win a race and clobber a newer one's result (or a
        // local optimistic update made while it was still in flight).
        state.latestRequestId = action.meta.requestId;
      })
      .addCase(fetchTermsData.fulfilled, (state, action) => {
        if (action.meta.requestId !== state.latestRequestId) return;

        state.loading = false;
        state.error = null;
        state.mainMemberName = action.payload.mainMemberName;
        state.moderatorGroups = action.payload.moderatorGroups;
        state.currentAuthId = action.payload.currentAuthId;
        state.accounts = action.payload.accounts;
        state.chooseAccountPopup = toChoosePopup(action.payload.accounts);
        state.isModerator = action.payload.isModerator;
        state.anyOtherAccountHasIssues = action.payload.accounts.some(acc => acc.current && String(acc.authId) !== String(action.payload.currentAuthId) && acc.hasChanges);
        state.anyAccountHasIssues = action.payload.accounts.some(acc => acc.current && acc.hasChanges);
      })
      .addCase(fetchTermsData.rejected, (state, action) => {
        if (action.meta.requestId !== state.latestRequestId) return;
        state.loading = false;
        const payload = action.payload as { status?: number; message?: string } | undefined;
        state.error = payload?.status === 401
          ? 'Unauthorized'
          : payload?.message || action.error.message || 'Failed to fetch page data';
      });
  },
});

export const {
  setLoading,
  setModeratorGroups,
  setMainMemberName,
  setAccounts,
  setCurrentAuthId,
  setIsModerator,
  setSwitchingAccount,
  setTermsData,
  setChoosePopupAccounts,
  updateAccountIssues,
  resetTerms,
  moderatorStatsFetchStarted,
  moderatorStatsFetchEnded,
} = termsSlice.actions;

export default termsSlice.reducer;

// ─── Selector ─────────────────────────────────────────────────────────────────

/** Simple state accessor — ChoosePopup reads this instead of the data prop */
export const selectChoosePopupAccounts = (state: { terms: TermsState }): ChoosePopupAccount[] =>
  state.terms.chooseAccountPopup;


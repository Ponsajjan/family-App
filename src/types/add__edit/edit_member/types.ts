export interface EditMemberFormValueTypes {
    id: number | null,
    name: string;
    gender: 'Male' | 'Female' | undefined;
    verified: boolean;
    pendingVerification: number;
    birth_date: string | null;
    birth_month: string | null;
    birth_year: string | null;
    deceased: boolean;
    death_date: string | null;
    death_month: string | null;
    death_year: string | null;
    phone_number: string | null;
    nickname: string;
    occupation: string;
    education: string;
    birthPlace: string;
    address: string;
    city: string;
    district: string;
    state: string;
    country: string;
    additionalInfo: string;
    descendant: string | undefined;
    father: string;
    mother: string;
    siblings: string;
};

export interface EditMemberFormErrorTypes {
    name?: string
    gender?: string,
    descendant?: string,
    birth_day?: string,
    death_day?: string,
    phone_number?: string
}

export const EditMemberDefaultFormValue: EditMemberFormValueTypes = {
    id: null,
    name: '',
    gender: undefined,
    verified: false,
    pendingVerification: 0,
    birth_date: null,
    birth_month: null,
    birth_year: null,
    deceased: false,
    death_date: null,
    death_month: null,
    death_year: null,
    phone_number: null,
    nickname: '',
    occupation: '',
    education: '',
    birthPlace: '',
    address: '',
    city: '',
    district: '',
    state: '',
    country: '',
    additionalInfo: '',
    descendant: undefined,
    father: '',
    mother: '',
    siblings: ''
};

export const EditMemberDefaultFormErrorValue: EditMemberFormErrorTypes = {
    name: '',
    birth_day: '',
    death_day: '',
};

export interface AllowedEditTypes {
    editGender: boolean,   // ----- New World Order gone wrong -----
    editDescendant: boolean
}
export const DefaultAllowedEdits: AllowedEditTypes = {
    editGender: false,     // ----- New World Order gone wrong -----
    editDescendant: false
}
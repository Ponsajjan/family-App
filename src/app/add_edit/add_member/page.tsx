"use client";

import { useState } from "react";
import Link from "next/link";
import { AddMember, BackButton } from "@/utils/Icons";
import Container from "@/components/Container";
import { AddMemberDefaultFormValue, AddMemberDefaultErrorValue, AddMemberFormValueTypes, AddMemberFormErrorTypes } from "@/types/add__edit/add_member/types";
import { validateAddMemberForm } from "@/utils/add_edit/add_members/validateAddMemberForm";
import { useToast } from "@/components/Toast";
import AddMemberForm from "@/components/forms/AddMemberForm";
import { useAuth } from "@/contexts/AuthContext";
import { LinkButtonOutline } from "@/components/Button";
import { appFetch } from "@/utils/appFetch";
import { useDispatch, useSelector } from "react-redux";
import { updateAccountIssues } from "@/store/slices/termsSlice";
import { useSWRConfig } from "swr";
import { RootState } from "@/store";

export default function AddMemberDetails() {
  const toast = useToast();
  const [loading, setLoading] = useState<boolean>(false);
  const [formData, setFormData] = useState<AddMemberFormValueTypes>(AddMemberDefaultFormValue);
  const [errors, setErrors] = useState<AddMemberFormErrorTypes>(AddMemberDefaultErrorValue);
  const [submitError, setSubmitError] = useState<string>("");
  const { logout } = useAuth();
  const dispatch = useDispatch();
  const { mutate } = useSWRConfig();
  const { anyOtherAccountHasIssues } = useSelector((state: RootState) => state.terms);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (loading) return;
    const target = e.target as HTMLInputElement | HTMLTextAreaElement;
    const name = target.name;
    const value = target.value;
    const type = (target as HTMLInputElement).type;
    const checked = (target as HTMLInputElement).checked;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
    setSubmitError("");
  };

  const handleDateBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const dateFields = ['birth_date', 'birth_month', 'death_date', 'death_month'];
    if (dateFields.includes(name) && value.length === 1) {
      setFormData((prev) => ({ ...prev, [name]: value.padStart(2, '0') }));
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const capitalizeWords = (name: string) => {
      return name.replace(/\b\w/g, (char) => char.toUpperCase())
        .replace(/\b\w+\b/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .replace(/,\s*\w/g, (char) => char.toUpperCase());
    }

    const errorMessage = validateAddMemberForm(formData);
    if (Object.keys(errorMessage).length) {
      setErrors(errorMessage);
      return;
    }
    try {
      setLoading(true);
      setSubmitError("");
      const deceased = formData.deceased;
      const descendant = formData.descendant === "Yes";
      const memberData = {
        name: capitalizeWords(formData.name)?.trim(),
        gender: formData.gender,
        birthDate: formData.birth_date ? parseInt(formData.birth_date, 10) : null,
        birthMonth: formData.birth_month ? parseInt(formData.birth_month, 10) : null,
        birthYear: formData.birth_year ? parseInt(formData.birth_year, 10) : null,
        deceased: formData.deceased,
        deathDate: deceased && formData.death_date ? parseInt(formData.death_date, 10) : null,
        deathMonth: deceased && formData.death_month ? parseInt(formData.death_month, 10) : null,
        deathYear: deceased && formData.death_year ? parseInt(formData.death_year, 10) : null,
        phoneNumber: formData.phone_number?.trim(),
        nickname: formData.nickname?.trim(),
        occupation: formData.occupation?.trim(),
        education: formData.education?.trim(),
        birthPlace: formData.birthPlace?.trim(),
        address: formData.address?.trim(),
        city: formData.city?.trim(),
        district: formData.district?.trim(),
        state: formData.state?.trim(),
        country: formData.country?.trim(),
        additionalInfo: formData.additionalInfo?.trim(),
        descendant: descendant,
        father: descendant ? null : capitalizeWords(formData.father).trim(),
        mother: descendant ? null : capitalizeWords(formData.mother).trim(),
        siblings: descendant ? null : capitalizeWords(formData.siblings).trim()
      };

      const response = await appFetch("/api/addMember", {
        method: "POST",
        headers: {
          "Content-Type": 'application/json'
        },
        body: JSON.stringify(memberData),
      });

      const result = await response.json();
      // Handle 401 Unauthorized
      if (response.status === 401) {
        logout();
        return;
      }
      if (!response.ok) {
        const errorMsg = result.error || "Something went wrong";
        toast?.show(errorMsg, "error", 5000);
        setSubmitError(errorMsg);
        return
      }
      dispatch(updateAccountIssues({
        hasChanges: true,
        anyOtherAccountHasIssues: anyOtherAccountHasIssues
      }));
      mutate('/api/moderator', undefined, { revalidate: false });
      toast?.show(result.message, "success", 5000);
      setFormData(AddMemberDefaultFormValue);
      setErrors(AddMemberDefaultErrorValue);
      setSubmitError("");


    } catch (error: any) {
      const errorMsg = error.message || "An unexpected error occurred.";
      toast?.show(errorMsg, "error", 5000);
      setSubmitError(errorMsg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Container>
      <div className="w-full md:max-w-xl px-4 py-5 md:py-10 mx-auto">
        <div className="flex justify-start items-center mb-3">
          <span className="hidden md:block"><AddMember /></span>
          <Link href={"/add_edit?mode=add"} className="md:hidden block">
            <span><BackButton /></span>
          </Link>
          <p className="text-2xl font-semibold text-center text-text_color underline pl-3">
            Add Member
          </p>
        </div>
        <AddMemberForm
          formData={formData}
          loading={loading}
          errors={errors}
          handleInputChange={handleInputChange}
          handleDateBlur={handleDateBlur}
          handleFormSubmit={handleFormSubmit}
          submitError={submitError}
        />
        <LinkButtonOutline buttonText="Cancel" disabled={loading} linkto="/add_edit?mode=add" className="hidden md:block" />
      </div>
    </Container>
  );
}
"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Container from "@/components/Container";
import { LinkButtonOutline } from "@/components/Button";
import MemberList from "@/components/MemberList";
import { BackButton, EditMember, Warning } from "@/utils/Icons";
import { useToast } from "@/components/Toast";
import { AllowedEditTypes, DefaultAllowedEdits, EditMemberDefaultFormErrorValue, EditMemberDefaultFormValue, EditMemberFormErrorTypes, EditMemberFormValueTypes } from "@/types/add__edit/edit_member/types";
import EditMemberForm from "@/components/forms/EditMemberForm";
import { validateEditMemberForm } from "@/utils/add_edit/edit_members/validateEditMemberForm";
import { useAuth } from "@/contexts/AuthContext";
import SlidePanel from "@/components/SlidePanel";
import { useSWRConfig } from "swr";
import { appFetch } from "@/utils/appFetch";
import { useDispatch, useSelector } from "react-redux";
import { updateAccountIssues } from "@/store/slices/termsSlice";
import { RootState } from "@/store";

export default function EditMemberDetails() {
  const toast = useToast();
  const [showList, setShowList] = useState(false);
  const [editedMember, setEditedMember] = useState('')
  const [formData, setFormData] = useState<EditMemberFormValueTypes>(EditMemberDefaultFormValue);
  const [allowedEdit, setAllowedEdit] = useState<AllowedEditTypes>(DefaultAllowedEdits);
  const [errors, setErrors] = useState<EditMemberFormErrorTypes>(EditMemberDefaultFormErrorValue);
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const { logout } = useAuth();
  const dispatch = useDispatch();
  const { mutate } = useSWRConfig();
  const { anyOtherAccountHasIssues } = useSelector((state: RootState) => state.terms);

  const handleSelectedValue = (name: string, id: number) => {
    setFormData((prev) => ({ ...prev, name, id }));
    setShowList(false);
  };

  useEffect(() => {
    if (formData.id) {
      // Abort (and ignore) this request if the selection changes before it
      // resolves, so a slower response for a previously selected member can't
      // overwrite the form for the current one.
      const controller = new AbortController();
      const fetchMember = async () => {
        try {
          setLoading(true)
          const response = await appFetch(`/api/editMember/${formData.id}`,
            {
              method: 'GET',
              headers: {
                'Content-Type': 'application/json'
              },
              signal: controller.signal,
            }
          );
          if (controller.signal.aborted) return;
          // Handle 401 Unauthorized
          if (response.status === 401) {
            logout();
            return;
          }
          if (!response.ok) throw new Error('Failed to fetch member details');
          const { data } = await response.json();
          if (controller.signal.aborted) return;
          setEditedMember(data.formData.name)
          setFormData(data.formData);
          setAllowedEdit(data.allowEdit)
          setErrors(EditMemberDefaultFormErrorValue);
          setSubmitError("");
        } catch (error: any) {
          if (controller.signal.aborted) return;
          toast?.show(error.message || "Failed to fetch member", "error", 5000);
        } finally {
          if (!controller.signal.aborted) setLoading(false)
        }
      }

      fetchMember()
      return () => controller.abort();
    }
  }, [formData.id, toast, logout]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (loading) return
    setShowList(false)
    const { name, value, type, checked } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox"
        ? checked
        : value,
    }));
    // Clear error when input is updated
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors = validateEditMemberForm(formData);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    try {
      setSubmitting(true);
      setSubmitError("");
      // const capitalizeWords = (name: string) => {
      //   return name.replace(/\b\w/g, (char) => char.toUpperCase())
      //   .replace(/\b\w+\b/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()); 
      // }

      const deceased = formData.deceased;
      const descendant = formData.descendant === "Yes";
      const memberData = {
        id: formData.id,
        name: formData.name?.trim(),
        gender: formData.gender,
        birthDate: formData.birth_date || null,
        birthMonth: formData.birth_month || null,
        birthYear: formData.birth_year || null,
        deceased: deceased,
        deathDate: deceased ? formData.death_date || null : null,
        deathMonth: deceased ? formData.death_month || null : null,
        deathYear: deceased ? formData.death_year || null : null,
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
        father: descendant ? null : formData.father?.trim(),
        mother: descendant ? null : formData.mother?.trim(),
        siblings: descendant ? null : formData.siblings?.trim()
      };
      const response = await appFetch(`/api/editMember/${formData.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": 'application/json'
        },
        body: JSON.stringify(memberData),
      });
      if (response.status === 401) {
        logout();
        return;
      }
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "Failed to update member");
      } else {
        if (result.isRequest) {
          dispatch(updateAccountIssues({
            hasChanges: true,
            anyOtherAccountHasIssues: anyOtherAccountHasIssues
          }));
          mutate('/api/moderator', undefined, { revalidate: false });
        }
        toast?.show(result.message, "success", 5000);
        setEditedMember('')
        setFormData(EditMemberDefaultFormValue);
        setErrors(EditMemberDefaultFormErrorValue);
        setSubmitError("");
      }
    } catch (error: any) {
      const errorMsg = error.message || "Failed to update member";
      toast?.show(errorMsg, "error", 5000);
      setSubmitError(errorMsg);
    } finally {
      setSubmitting(false);

    }
  };

  return (
    <div className="md:flex text-text_color relative">
      <Container className='relative h-full'>
        {(loading || submitting) && <div className={`absolute inset-0 flex justify-center items-start bg-gray-50/30 z-20 cursor-wait`}>
          <p className="mt-20 px-2 bg-field_color border border-border_color text-text_color rounded-md z-[100]">{loading ? 'Loading...' : 'Submitting...'}</p>
        </div>}
        <div className="w-full md:max-w-xl px-4 py-5 md:py-10 mx-auto">
          <div className="mb-3">
            <div className="flex justify-between items-center">
              <div className="flex items-center">
                <span className="hidden md:block"><EditMember /></span>
                <Link href={"/add_edit?mode=edit"} className="md:hidden block">
                  <span><BackButton /></span>
                </Link>
                <p className="cursor-default text-2xl font-semibold text-text_color underline pl-3">
                  Edit {editedMember ? editedMember : 'Member'}
                </p>
              </div>
            </div>
          </div>
          {(formData.pendingVerification > 0) && <p className="w-full py-1 px-2 my-6 border border-border_color border-dashed rounded-md bg-field_color"><span className='inline-block align-bottom pr-2'><Warning /></span>{formData.pendingVerification} pending verification</p>}
          <EditMemberForm
            handleSubmit={handleSubmit}
            formData={formData}
            setShowList={setShowList}
            handleInputChange={handleInputChange}
            handleDateBlur={handleDateBlur}
            errors={errors}
            allowedEdit={allowedEdit}
            submitting={submitting}
            submitError={submitError}
          />
          <LinkButtonOutline buttonText="Cancel" linkto="/add_edit?mode=edit" className="hidden md:block" />
        </div>
      </Container>
      <SlidePanel setShowDetails={setShowList} showDetails={showList} >
        <MemberList
          forType={'editMember'}
          getSelectedValues={formData}
          setSelectedValue={handleSelectedValue}
          openList={setShowList}
          multiselect={false}
          descendant={null}
        />
      </SlidePanel>
    </div>
  );
}
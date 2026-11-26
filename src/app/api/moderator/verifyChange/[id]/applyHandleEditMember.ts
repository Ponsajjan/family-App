interface RequestData {
  /** Only the changed fields, as stored in RequestDetails.details */
  formData: Record<string, any>;
  memberId: number;
  type: "Edit Member";
}

const INT_FIELDS = ['birthDate', 'birthMonth', 'birthYear', 'deathDate', 'deathMonth', 'deathYear'] as const;
const DEATH_FIELDS = ['deathDate', 'deathMonth', 'deathYear'] as const;
const NULLABLE_STRING_FIELDS = [
  'phoneNumber', 'nickname', 'occupation', 'education', 'birthPlace', 'address',
  'city', 'district', 'state', 'country', 'additionalInfo',
] as const;

const toInt = (v: any): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = parseInt(String(v), 10);
  return isNaN(n) ? null : n;
};

const toNullableString = (v: any): string | null => {
  if (v === null || v === undefined) return null;
  const s = String(v);
  return s === '' ? null : s;
};

const toBool = (v: any): boolean => v === true || v === 'Yes' || v === 'true';

/**
 * Applies a stored "Edit Member" request. `data.formData` must be the stored
 * request details (changed fields only); only those fields are written, every
 * other field keeps the member's current value.
 */
export const applyHandleEditMember = async (data: RequestData, tx: any) => {
  const changes = data.formData || {};
  const has = (key: string) => Object.prototype.hasOwnProperty.call(changes, key);

  const current = await tx.member.findUnique({
    where: { id: data.memberId },
    select: { id: true, deceased: true },
  });
  if (!current) {
    throw new Error("Member not found");
  }

  const memberUpdateData: Record<string, any> = {};

  if (has('name')) {
    const name = typeof changes.name === 'string' ? changes.name.trim() : '';
    if (!name) throw new Error("Name cannot be empty");
    memberUpdateData.name = name;
  }

  if (has('gender') && changes.gender) {
    memberUpdateData.gender = String(changes.gender);
  }

  if (has('descendant')) {
    memberUpdateData.descendant = toBool(changes.descendant);
  }

  for (const key of INT_FIELDS) {
    if (has(key)) memberUpdateData[key] = toInt(changes[key]);
  }

  for (const key of NULLABLE_STRING_FIELDS) {
    if (has(key)) memberUpdateData[key] = toNullableString(changes[key]);
  }

  const deceased = has('deceased') ? toBool(changes.deceased) : current.deceased;
  if (has('deceased')) memberUpdateData.deceased = deceased;
  if (!deceased) {
    // Death date fields only make sense for deceased members
    for (const key of DEATH_FIELDS) {
      if (has(key) || has('deceased')) memberUpdateData[key] = null;
    }
  }

  if (Object.keys(memberUpdateData).length > 0) {
    await tx.member.update({
      where: { id: data.memberId },
      data: memberUpdateData,
    });
  }

  // Handle non-descendant relations
  const becameDescendant = has('descendant') && toBool(changes.descendant);
  if (becameDescendant) {
    await tx.nonDescendantRelation.deleteMany({
      where: { memberId: data.memberId },
    });
  } else if (has('father') || has('mother') || has('siblings')) {
    const relationUpdate: Record<string, string | null> = {};
    if (has('father')) relationUpdate.fatherName = toNullableString(changes.father);
    if (has('mother')) relationUpdate.motherName = toNullableString(changes.mother);
    if (has('siblings')) relationUpdate.siblingNames = toNullableString(changes.siblings);

    await tx.nonDescendantRelation.upsert({
      where: { memberId: data.memberId },
      update: relationUpdate,
      create: {
        memberId: data.memberId,
        fatherName: null,
        motherName: null,
        siblingNames: null,
        ...relationUpdate,
      },
    });

    // If the edit cleared every non-descendant field, remove the now-empty row
    const relation = await tx.nonDescendantRelation.findUnique({
      where: { memberId: data.memberId },
      select: { fatherName: true, motherName: true, siblingNames: true },
    });
    if (relation && !relation.fatherName && !relation.motherName && !relation.siblingNames) {
      await tx.nonDescendantRelation.deleteMany({
        where: { memberId: data.memberId },
      });
    }
  }

  return {
    success: true,
    message: "Successfully Updated Member Edit",
  };
};

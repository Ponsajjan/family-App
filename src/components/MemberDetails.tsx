
import { Condolences, Female2, Male2, Verified } from '@/utils/Icons';
import { DateInfo, InformationSection, MemberItem, PhoneNumberItem } from '@/components/MemberDetailsComponents';

function MemberDetails({ data }: { data: any }) {
    return (
        <>
            {/* Header Section */}
            <div className='sticky top-0 z-10 bg-field_color pt-4 pb-2.5 md:pb-1 px-4 border-b border-border_color/40'>
                <div className='flex gap-2 items-center w-full pb-1.5 md:pb-3'>
                    <div
                        className='border border-border_color p-2 rounded-md bg-main_background relative'
                        aria-label={`${data.generalInformation.gender}${data.generalInformation.deceased ? ', deceased' : ''}`}
                        role="img"
                    >
                        {data.generalInformation.gender === 'Male' ? <Male2 aria-hidden="true" /> : <Female2 aria-hidden="true" />}
                        {data.generalInformation.deceased && (
                            <span className='absolute -bottom-2 -right-2' aria-hidden="true"><Condolences /></span>
                        )}
                    </div>
                    <div className='w-full'>
                        <div className='text-lg font-semibold flex items-center'>
                            <span>{data.generalInformation.name || 'Name Unavailable'}</span>
                            {data.generalInformation.verified && (
                                <span className='pl-2' aria-label="Verified member"><Verified aria-hidden="true" /></span>
                            )}
                        </div>

                        <DateInfo
                            prefix="Born At"
                            date={data.generalInformation.birthDate}
                            month={data.generalInformation.birthMonth}
                            year={data.generalInformation.birthYear}
                        />

                        {data.generalInformation.deceased && (
                            <DateInfo
                                prefix="Died At"
                                date={data.generalInformation.deathDate}
                                month={data.generalInformation.deathMonth}
                                year={data.generalInformation.deathYear}
                                fallback="Deceased"
                            />
                        )}
                    </div>
                </div>
                {data.mainMemberName && (
                    <div className='mr-0 ml-auto text-xs text-text_color/60 w-fit'>
                        {data.isMainMember ? '---  Main Member' : `--- ${data.mainMemberName} Family`}
                    </div>
                )}
            </div>

            <div className="px-4 pb-6">
                {/* Relation Information */}
                {data.relationInformation && (
                    <InformationSection title="Relation Information">
                        <MemberItem label="Father" value={data.relationInformation.father} />
                        <MemberItem label="Mother" value={data.relationInformation.mother} />
                        <MemberItem label="Father" value={data.relationInformation.nonDescendantRelations?.fatherName} />
                        <MemberItem label="Mother" value={data.relationInformation.nonDescendantRelations?.motherName} />
                        <MemberItem label="Partner" value={data.relationInformation.partner} />
                        <MemberItem
                            label={data.relationInformation.children?.length > 1 ? 'Children' : 'Child'}
                            value={data.relationInformation.children}
                            isList
                        />
                        <MemberItem
                            label={data.relationInformation.siblings?.length > 1 ? 'Siblings' : 'Sibling'}
                            value={data.relationInformation.siblings}
                            isList
                        />
                        <MemberItem
                            label={data.relationInformation.nonDescendantRelations?.siblingNames?.length > 1 ? 'Siblings' : 'Sibling'}
                            value={data.relationInformation.nonDescendantRelations?.siblingNames}
                        />
                    </InformationSection>
                )}

                {/* Contact Information */}
                {data.contactInformation && (
                    <InformationSection title="Contact Information">
                        <PhoneNumberItem value={data.contactInformation.phoneNumber} />
                        <MemberItem label="Address" value={data.contactInformation.address} />
                        <MemberItem label="City/Locality" value={data.contactInformation.city} />
                        <MemberItem label="District" value={data.contactInformation.district} />
                        <MemberItem label="State/Region" value={data.contactInformation.state} />
                        <MemberItem label="Country" value={data.contactInformation.country} />
                    </InformationSection>
                )}

                {/* Personal Information */}
                {data.personalInformation && (
                    <InformationSection title="Personal Information">
                        <MemberItem label="Nickname" value={data.personalInformation.nickname} />
                        <MemberItem label="Birth Place" value={data.personalInformation.birthPlace} />
                        <MemberItem label="Occupation" value={data.personalInformation.occupation} />
                        <MemberItem label="Education" value={data.personalInformation.education} />
                    </InformationSection>
                )}

                {/* Additional Information */}
                {data.additionalInformation && (
                    <InformationSection title="Additional Information">
                        <MemberItem value={data.additionalInformation.additionalInfo} />
                    </InformationSection>
                )}
            </div>
        </>
    )
}

export default MemberDetails
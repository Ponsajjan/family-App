"use client"

import { useSelector } from 'react-redux'
import { RootState } from '@/store'
import Link from 'next/link';
import { WhatsAppIcon } from '@/utils/Icons';
import { whatsAppLink } from '@/utils/whatsApp';
import NotificationToggle from '@/components/NotificationToggle';
import ContrastToggle from '@/components/ContrastToggle';

export default function Terms() {
  const { loading, moderatorGroups } = useSelector((state: RootState) => state.terms);

  return (
    <>
      <NotificationToggle />
      <ContrastToggle />
      <div className="bg-field_color shadow-md border border-border_color rounded-lg p-4 mb-4">
        <h2 className="text-xl flex items-center font-medium md:font-semibold mb-4">
          {moderatorGroups.some(g => g.moderators.length > 1) || moderatorGroups.length > 1 ? 'Moderators' : 'Moderator'}
        </h2>
        {loading ? <div className='px-2 mb-1'>Loading...</div> : moderatorGroups.map((group: any, idx: number) => (
          <div key={group.id || idx} className={idx > 0 ? 'mt-4 pt-4 border-t border-border_color' : ''}>
            {moderatorGroups.length > 1 && (
              <div className='font-medium mb-2 opacity-80 text-sm italic'>
                {group.mainMemberName} Family
              </div>
            )}
            <ul>
              {group.moderators.map((member: any, index: number) => (
                <li key={index} className='mb-2 flex items-end gap-2'>
                  <Link href={`tel:${member.moderatorContact}`} className='flex-1 min-w-0 flex items-end justify-between'>
                    <span>{member.moderatorName}</span>
                    <span className='border-b border-dashed border-border_color block w-full mx-2 mb-2' />
                    <span className='whitespace-nowrap'>{member.moderatorContact}</span>
                  </Link>
                  {whatsAppLink(member.moderatorContact) && (
                    <a
                      href={whatsAppLink(member.moderatorContact)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Message ${member.moderatorName} on WhatsApp`}
                      title="Message on WhatsApp"
                      className='shrink-0 p-1 rounded-md border border-border_color md:hover:bg-field_hover'
                    >
                      <WhatsAppIcon className="w-5 h-5" />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </>
  )
}
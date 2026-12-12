import Link from "next/link";

const style = "self-start inline-flex items-center gap-1 text-sm opacity-70 md:hover:opacity-100 py-1";

/** "← Label" back control shown at the top of a page's content. Pass href to link, or onClick for in-page navigation. */
export default function BackLink({ label, href, onClick, className = '' }: {
  label: string; href?: string; onClick?: () => void; className?: string;
}) {
  const content = <><span aria-hidden="true">←</span> {label}</>;
  if (href) return <Link href={href} className={`${style} ${className}`}>{content}</Link>;
  return <button type="button" onClick={onClick} className={`${style} ${className}`}>{content}</button>;
}

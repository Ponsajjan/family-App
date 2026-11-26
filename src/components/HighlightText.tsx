import React from 'react';

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

interface HighlightTextProps {
    text: string | null | undefined;
    search?: string | null;
    highlightClassName?: string;
}

/**
 * Renders `text` with case-insensitive matches of `search` wrapped in a span.
 * Renders React children only (no HTML injection), so user data is always escaped.
 */
export default function HighlightText({
    text,
    search,
    highlightClassName = 'bg-accent_color text-accent_contrast',
}: HighlightTextProps) {
    const value = text ?? '';
    const term = (search ?? '').trim() ? search! : '';
    if (!term) return <>{value}</>;

    const regex = new RegExp(`(${escapeRegExp(term)})`, 'gi');
    const parts = value.split(regex);
    const lower = term.toLowerCase();

    return (
        <>
            {parts.map((part, i) =>
                part && part.toLowerCase() === lower ? (
                    <span key={i} className={highlightClassName}>{part}</span>
                ) : (
                    <React.Fragment key={i}>{part}</React.Fragment>
                )
            )}
        </>
    );
}

import React from 'react';

/**
 * Renders a message string as plain text (never as HTML). Server messages use a
 * tiny subset of markup for emphasis (e.g. "added for <b>verification</b>"), so
 * literal `<b>…</b>` and `<br>` tokens are turned into React elements; everything
 * else, including user-provided names, is rendered as escaped text.
 */
export default function SafeMessage({ text }: { text: React.ReactNode }) {
    if (typeof text !== 'string') return <>{text}</>;

    const nodes: React.ReactNode[] = [];
    const tokenRe = /<b>([\s\S]*?)<\/b>|<br\s*\/?>/gi;
    let last = 0;
    let match: RegExpExecArray | null;
    let key = 0;
    while ((match = tokenRe.exec(text)) !== null) {
        if (match.index > last) nodes.push(text.slice(last, match.index));
        if (match[1] !== undefined) nodes.push(<b key={key++}>{match[1]}</b>);
        else nodes.push(<br key={key++} />);
        last = match.index + match[0].length;
    }
    if (last < text.length) nodes.push(text.slice(last));

    return <>{nodes.map((n, i) => (typeof n === 'string' ? <React.Fragment key={`t${i}`}>{n}</React.Fragment> : n))}</>;
}

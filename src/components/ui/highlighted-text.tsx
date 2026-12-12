import { Fragment } from "react";

// Renders admin-edited headings: *word* becomes a highlighted span and each new
// line a <br />. Plain text only; nothing in it is treated as HTML.
export function HighlightedText({ text, highlightClassName = "text-[#fe9800]", lineClassName }: {
    text: string;
    highlightClassName?: string;
    // Applied to every line except the last, e.g. to stop a first line wrapping.
    lineClassName?: string;
}) {
    const lines = text.split("\n");
    return (
        <>
            {lines.map((line, i) => {
                const parts = line.split(/\*([^*]+)\*/);
                const content = parts.map((part, j) =>
                    j % 2 === 1 ? <span key={j} className={highlightClassName}>{part}</span> : <Fragment key={j}>{part}</Fragment>,
                );
                const isLast = i === lines.length - 1;
                return (
                    <Fragment key={i}>
                        {lineClassName && !isLast ? <span className={lineClassName}>{content}</span> : content}
                        {!isLast && <br />}
                    </Fragment>
                );
            })}
        </>
    );
}

/**
 * Lesson text as the teacher typed it: plain text with line breaks kept and
 * web addresses made clickable. Never treated as HTML.
 */
export function LessonBody({ text }: { text: string }) {
  // The capture group keeps the URLs: odd entries are links. A full stop or
  // bracket closing the sentence is not part of the address.
  const parts = text.split(/(https?:\/\/[^\s<>"]*[^\s<>"'.,;:!?)\]])/g);

  return (
    <div className="max-w-prose whitespace-pre-wrap break-words text-base leading-7">
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <a
            key={i}
            href={part}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="text-primary underline underline-offset-4"
          >
            {part}
          </a>
        ) : (
          part
        ),
      )}
    </div>
  );
}

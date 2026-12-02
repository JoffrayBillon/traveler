import type { TripInstruction } from "@traveler/api/trips/instructions";
import { normalizeInstructionLink } from "@traveler/lib/instruction-link";
import ReactMarkdown, { type Components } from "react-markdown";

const elements = ["a", "br", "em", "li", "ol", "p", "strong", "ul"];

const components: Components = {
  a({ children, href }) {
    if (!href) return <>{children}</>;
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold text-accent underline underline-offset-3 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        {children}
      </a>
    );
  },
};

export function TripInstructionBody({
  message,
  format,
}: Pick<TripInstruction, "message" | "format">) {
  if (format !== "markdown")
    return <p className="whitespace-pre-wrap wrap-anywhere">{message}</p>;

  return (
    <div className="grid min-w-0 gap-2 wrap-anywhere [&_ol]:list-decimal [&_ol]:ps-5 [&_p]:whitespace-pre-line [&_ul]:list-disc [&_ul]:ps-5">
      <ReactMarkdown
        allowedElements={elements}
        components={components}
        skipHtml
        unwrapDisallowed
        urlTransform={normalizeInstructionLink}
      >
        {message}
      </ReactMarkdown>
    </div>
  );
}

import { Button } from "@traveler/components/ui";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { Disclosure, DisclosurePanel } from "react-aria-components";

export function TransportEditorCard({
  id,
  title,
  summary,
  children,
}: {
  id: string;
  title: string;
  summary?: string;
  children: ReactNode;
}) {
  return (
    <Disclosure
      id={id}
      className="group min-w-0 rounded-card border border-border"
    >
      <Button
        slot="trigger"
        appearance="quiet"
        className="flex w-full min-w-0 justify-between gap-3 px-4 py-3 text-left"
      >
        <span className="flex min-w-0 flex-col items-start gap-1">
          <span className="break-words text-sm font-semibold [overflow-wrap:anywhere]">
            {title}
          </span>
          {summary && (
            <span className="text-xs font-normal text-content-muted [overflow-wrap:anywhere]">
              {summary}
            </span>
          )}
        </span>
        <ChevronDown
          aria-hidden="true"
          size={18}
          className="shrink-0 transition-transform group-data-[expanded]:rotate-180"
        />
      </Button>
      <DisclosurePanel className="min-w-0 data-[expanded]:border-t data-[expanded]:border-border">
        <div className="min-w-0 p-4">{children}</div>
      </DisclosurePanel>
    </Disclosure>
  );
}

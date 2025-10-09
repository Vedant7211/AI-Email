import React, { type ComponentProps } from "react";
import DOMPurify from "dompurify";
import useThreads from "@/hooks/use-threads";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { Badge } from "@/components/ui/badge";

const ThreadList = () => {
  const { threads , setThreadId, threadId} = useThreads();

 const groupedThreads = threads?.reduce(
   (acc, thread) => {
     const date = format(thread.lastMessageDate ?? new Date(), "yyyy-MM-dd");
     if (!acc[date]) {
       acc[date] = [];
     }
     acc[date].push(thread);
     return acc;
   },
   {} as Record<string, typeof threads>,
 );
  return (
    <div className="max-h-[calc(100vh-120px)] max-w-full overflow-y-scroll">
      <div className="flex flex-col gap-2 p-4 pt-0">
        {Object.entries(groupedThreads ?? {}).map(([date, threads]) => (
          <div key={date}>
            <div className="text-muted-foreground mt-4 text-xs font-medium first:mt-0">
              {format(new Date(date), "MMMM d, yyyy")}
            </div>
            {threads.map((thread) => {
              return (
                <button
                  onClick={() => {
                    setThreadId(thread.id);
                  }}
                  key={thread.id}
                  className={cn(
                    "relative flex flex-col items-start gap-2 rounded-lg border p-3 text-left text-sm transition-all",
                    thread.id === threadId ? "bg-accent" : "",
                  )}
                >
                <div className="flex w-full flex-col gap-2">
                    <div className="flex items-center">
                      <div className="flex items-center gap-2">
                        <div className="font-semifold">
                          {thread.emails.at(-1)?.from.name}
                        </div>
                      </div>
                      <div className={cn("ml-auto text-xs")}>
                        {formatDistanceToNow(
                          thread.emails.at(-1)?.sentAt ?? new Date(),
                        )}
                      </div>
                    </div>
                    <div className="text-xs font-medium"> {thread.subject}</div>
                  </div>
                  <div
                    className="text-muted-foreground line-clamp-2 text-xs"
                    dangerouslySetInnerHTML={{
                      __html: DOMPurify.sanitize(
                        thread.emails.at(-1)?.bodySnippet ?? "",
                        {
                          USE_PROFILES: { html: true },
                        },
                      ),
                    }}
                  ></div>
                  <div className="flex items-center gap-2">
                    {thread.emails[0]?.sysLabels.map((label) => (
                      <Badge
                        key={label}
                        variant={getBadgeVariantFromLabel(label)}
                      >
                        {label}
                      </Badge>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

function getBadgeVariantFromLabel(
  label: string,
): ComponentProps<typeof Badge>["variant"] {
  if (["work"].includes(label.toLowerCase())) {
    return "default";
  }

  if (["personal"].includes(label.toLowerCase())) {
    return "outline";
  }

  return "secondary";
}

export default ThreadList;

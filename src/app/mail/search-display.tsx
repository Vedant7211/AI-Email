import React, { useEffect } from "react";
import { useAtom} from "jotai";
import { searchValueAtom, isSearchingAtom } from "./searchbar";
import {api} from "@/trpc/react";
import { useDebounceValue } from "usehooks-ts";
import useThreads from "@/hooks/use-threads";
import { Loader2 } from "lucide-react";
import DOMPurify from "dompurify";
import { toast } from "sonner";
import { useThread } from "@/hooks/use-thread";

export const SearchDisplay = () => {
  const [searchValue, setSearchValue] = useAtom(searchValueAtom);
  const [isSearching, setIsSearching] = useAtom(isSearchingAtom);
    const [, setThreadId] = useThread();

  const search = api.account.searchEmails.useMutation();
  const [debouncedValue] = useDebounceValue(searchValue, 500);
  const { accountId } = useThreads();

  useEffect(() => {
     if (!debouncedValue || !accountId) {
       console.log('Search not triggered:', { debouncedValue, accountId });
       return;
     }
     console.log('Triggering search:', { accountId, debouncedValue });
     search.mutate({ accountId, query: debouncedValue });
  }, [debouncedValue, accountId]);

  // If no search value, don't show anything
  if (!searchValue) {
    return null;
  }
  return (
    <div className="max-h-[calc(100vh-50px)] overflow-y-scroll p-4">
      <div className="mb-4 flex items-center gap-2">
        <h2 className="text-sm text-gray-600 dark:text-gray-400">
          Your search for "{searchValue}" came back with...
        </h2>
        {search.isPending && (
          <Loader2 className="size-4 animate-spin text-gray-400" />
        )}
      </div>
      {search.data?.hits.length === 0 ? (
        <div>
          <p>No results found.</p>
          <p className="text-xs text-gray-400 mt-2">
            Debug: {JSON.stringify({ 
              hasData: !!search.data, 
              hitsLength: search.data?.hits?.length,
              isError: search.isError,
              error: search.error?.message 
            })}
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {search.data?.hits.map((hit) => (
            <li
              onClick={() => {
                if (!hit.document.threadId) {
                  toast("This message is not part of a thread");
                  return;
                }
                setIsSearching(false);
                setThreadId(hit.document.threadId);
              }}
              key={hit.id}
              className="cursor-pointer rounded-md border p-4 transition-all hover:bg-gray-100 dark:hover:bg-gray-900"
            >
              <h3 className="text-base font-medium">{hit.document.title}</h3>
              <p className="text-sm text-gray-500">From: {hit.document.from}</p>
              <p className="text-sm text-gray-500">
                To: {hit.document.to.join(", ")}
              </p>
              <p
                className="mt-2 text-sm"
                dangerouslySetInnerHTML={{
                  __html: DOMPurify.sanitize(hit.document.rawBody, {
                    USE_PROFILES: { html: true },
                  }),
                }}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
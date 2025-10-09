import React from "react";
import { api } from "@/trpc/react";
import { useLocalStorage } from "usehooks-ts";
import {  atom, useAtom } from "jotai";

const threadIdAtom = atom<string | null>(null);

const useThreads = () => {
  const { data: accounts } = api.account.getAccounts.useQuery();
  const [accountId] = useLocalStorage("accountId", "");
  const [tab] = useLocalStorage("normalhuman-tab", "inbox");
  const [done] = useLocalStorage("normalhuman-done", false);
  const [threadId , setThreadId] = useAtom(threadIdAtom)

  // Check if accountId is valid (exists in user's accounts)
  const isValidAccountId = accountId && accounts?.some(account => account.id === accountId);

  const { data: threads, isFetching, refetch } =
    api.account.getThreads.useQuery(
      {
        accountId,
        tab,
        done,
      },
      {
        enabled: !!isValidAccountId && !!tab,
        placeholderData: (e) => e,
        refetchInterval: 5000,
      },
    );
  return { threads ,
    isFetching,
    refetch,
    accountId: isValidAccountId ? accountId : "",
    account: accounts?.find((account) => account.id === accountId),
    threadId,
    setThreadId,
  };
};

export default useThreads;

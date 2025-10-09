import React from "react";
import { api } from "@/trpc/react";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { SelectValue } from "@radix-ui/react-select";
import { useLocalStorage } from "usehooks-ts";
import { Plus } from "lucide-react";
import { getAurinkoAuthUrl } from "@/lib/aurinko";

const AccountSwitcher = ({ isCollapsed }: { isCollapsed: boolean }) => {
  const { data } = api.account.getAccounts.useQuery();
  const [accountId, setAccountId] = useLocalStorage("accountId", "");

  // Auto-select first account if none selected or if current account is invalid
  React.useEffect(() => {
    if (data && data.length > 0) {
      // Check if current accountId is valid (exists in the user's accounts)
      const isValidAccount = accountId && data.some(account => account.id === accountId);
      
      if (!isValidAccount) {
        console.log(`Invalid accountId detected: ${accountId}. Switching to first available account.`);
        // Clear invalid accountId and select first available account
        setAccountId(data[0]!.id);
      }
    } else if (data && data.length === 0 && accountId) {
      // User has no accounts but localStorage has an accountId - clear it
      console.log("No accounts available, clearing stored accountId");
      setAccountId("");
    }
  }, [data, accountId, setAccountId]);
  const { data: inboxThreads } = api.account.getNumThreads.useQuery(
    {
      accountId,
      tab: "inbox",
    },
    { 
      enabled: !!accountId,
      staleTime: 30000, // Consider data fresh for 30 seconds
      refetchOnWindowFocus: false, // Don't refetch when window gains focus
    }
  );
  const { data: sentThreads } = api.account.getNumThreads.useQuery(
    {
      accountId,
      tab: "sent",
    },
    { 
      enabled: !!accountId,
      staleTime: 30000,
      refetchOnWindowFocus: false,
    }
  );
  const { data: draftThreads } = api.account.getNumThreads.useQuery(
    {
      accountId,
      tab: "draft",
    },
    { 
      enabled: !!accountId,
      staleTime: 30000,
      refetchOnWindowFocus: false,
    }
  );
  if (!data) return <div className="p-2 text-sm text-muted-foreground">Loading accounts...</div>;

  return (
    <Select value={accountId} onValueChange={setAccountId}>
      <SelectTrigger
        className={cn(
          "flex w-full flex-1 items-center gap-2 [&_svg]:h-4 [&_svg]:w-4 [&_svg]:shrink-0 [&>span]:line-clamp-1 [&>span]:flex [&>span]:w-full [&>span]:items-center [&>span]:gap-1 [&>span]:truncate",
          isCollapsed &&
            "flex h-9 w-9 shrink-0 items-center justify-center p-0 [&>span]:w-auto [&>svg]:hidden",
        )}
        aria-label="Select account"
      >
        <SelectValue placeholder="Select an account">
          <span className={cn({ hidden: !isCollapsed })}>
            {data.find((account) => account.id === accountId)?.email?.[0]?.toUpperCase()}
          </span>
          <span className={cn({ hidden: isCollapsed, "ml-2": true })}>
            {data.find((account) => account.id === accountId)?.email}
          </span>
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {data.map((account) => (
          <SelectItem key={account.id} value={account.id}>
            {account.email}
          </SelectItem>
        ))}
        <div
          onClick={async () => {
            const authUrl = await getAurinkoAuthUrl("Google");
            window.location.href = authUrl;
          }}
          className="items center focus-bg:accent relative flex w-full cursor-pointer rounded-sm py-1.5 pr-8 pl-2 text-sm outline-none hover:bg-gray-100"
        >
          <Plus className="mr-1 size-4" />
          Add Account
        </div>
      </SelectContent>
    </Select>
  );
};

export default AccountSwitcher;

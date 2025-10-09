"use client";
import React from "react";
import { Nav } from "./nav";

import {
  AlertCircle,
  Archive,
  ArchiveX,
  File,
  Inbox,
  MessagesSquare,
  Send,
  ShoppingCart,
  Trash2,
  Users2,
} from "lucide-react";
import { usePathname } from "next/navigation";
import { useLocalStorage } from "usehooks-ts";
import { api } from "@/trpc/react";
import useThreads from "@/hooks/use-threads";
type Props = { isCollapsed: boolean };

const SideBar = ({ isCollapsed }: Props) => {
  const [tab] = useLocalStorage("normalhuman-tab", "inbox");
  const { accountId } = useThreads(); // Use validated accountId from useThreads

  const refetchInterval = 30000; // Reduced from 5s to 30s
  const { data: inboxThreads, error: inboxError, isLoading: inboxLoading } = api.account.getNumThreads.useQuery(
    {
      accountId,
      tab: "inbox",
    },
    { 
      enabled: !!accountId,
      refetchInterval,
      staleTime: 25000, // Consider data fresh for 25 seconds
      refetchOnWindowFocus: false,
    },
  );

  const { data: draftsThreads } = api.account.getNumThreads.useQuery(
    {
      accountId,
      tab: "draft",
    },
    { 
      enabled: !!accountId,
      refetchInterval,
      staleTime: 25000,
      refetchOnWindowFocus: false,
    },
  );
  const { data: sentThreads } = api.account.getNumThreads.useQuery(
    {
      accountId,
      tab: "sent",
    },
    { 
      enabled: !!accountId,
      refetchInterval,
      staleTime: 25000,
      refetchOnWindowFocus: false,
    },
  );
  return (
    <>
      <Nav
        isCollapsed={isCollapsed}
        links={[
          {
            title: "Inbox",
            label: inboxThreads?.toString(),
            icon: Inbox,
            variant: tab === "inbox" ? "default" : "ghost",
          },
          {
            title: "Drafts",
            label: draftsThreads?.toString(),
            icon: File,
            variant: tab === "drafts" ? "default" : "ghost",
          },
          {
            title: "Sent",
            label: sentThreads?.toString(),
            icon: Send,
            variant: tab === "sent" ? "default" : "ghost",
          },
        ]}
      />
    </>
  );
};

export default SideBar;

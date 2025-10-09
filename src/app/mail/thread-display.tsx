"use client";
import React from "react";
import { Archive, ArchiveX, Trash2, Clock, MoreVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import ReplyBox from "./reply-box";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarImage, AvatarFallback } from "@radix-ui/react-avatar";
import {format} from "date-fns";
import EmailDisplay from "./email-display";
import { useAtom } from "jotai";
import {isSearchingAtom}  from "./searchbar";
import { useThread } from "@/hooks/use-thread";
import useThreads from "@/hooks/use-threads";
import { SearchDisplay } from "./search-display";


const ThreadDisplay = () => {
  const [threadId, setThreadId] = useThread();
  const { threads, isFetching } = useThreads();
  const thread = threads?.find((t) => t.id === threadId);
  const [isSearching] = useAtom(isSearchingAtom);

  // Debug logging
  React.useEffect(() => {
    console.log("ThreadDisplay - threadId changed:", threadId);
    console.log("ThreadDisplay - found thread:", thread?.id, thread?.subject);
  }, [threadId, thread]);
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center p-2">
        <div className="flex items-center gap-2">
          <Button variant={"ghost"} size="icon" disabled={!thread}>
            <Archive className="size-4" />
          </Button>
          <Button variant={"ghost"} size="icon" disabled={!thread}>
            <ArchiveX className="size-4" />
          </Button>
          <Button variant={"ghost"} size="icon" disabled={!thread}>
            <Trash2 className="size-4" />
          </Button>
        </div>
        <Separator orientation="vertical" className="ml-2" />
        <Button variant={"ghost"} size="icon" disabled={!thread}>
          <Clock className="size-4" />
        </Button>
        <div className="ml-auto flex items-center">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button className="ml-2" variant={"ghost"} size="icon">
                <MoreVertical className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>My Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem>Profile</DropdownMenuItem>
              <DropdownMenuItem>Billing</DropdownMenuItem>
              <DropdownMenuItem>Team</DropdownMenuItem>
              <DropdownMenuItem>Subscription</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <Separator />
      {isSearching ? (
        <SearchDisplay />
      ) : (
        <>
          {thread ? (
            <div className="flex flex-1 flex-col overflow-scroll">
              <div className="flex items-start p-4">
                <div className="flex items-start gap-4 text-sm">
                  <Avatar>
                    <AvatarImage alt={"lol"} />
                    <AvatarFallback>
                      {thread?.emails[0]?.from?.name
                        ?.split(" ")
                        .map((chunk) => chunk[0])
                        .join("")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="grid gap-1">
                    <div className="font-semibold">
                      {thread.emails[0]?.from?.name}
                    </div>
                    <div className="line-clamp-1 text-xs">
                      {thread.emails[0]?.subject}
                    </div>
                    <div className="line-clamp-1 text-xs">
                      <span className="font-medium">Reply-To:</span>{" "}
                      {thread.emails[0]?.from?.address}
                    </div>
                  </div>
                </div>
                {thread.emails[0]?.sentAt && (
                  <div className="text-muted-foreground ml-auto text-xs">
                    {format(new Date(thread.emails[0].sentAt), "PPpp")}
                  </div>
                )}
              </div>
              <Separator />
              <div className="flex max-h-[calc(100vh-500px)] flex-col overflow-scroll">
                <div className="flex flex-col gap-4 p-6">
                  {thread.emails.map((email) => {
                    return <EmailDisplay key={email.id} email={email} />;
                  })}
                </div>
              </div>
              <div className="flex-1"></div>
              <Separator className="mt-auto" />
              <ReplyBox />
            </div>
          ) : (
            <>
              <div className="text-muted-foreground p-8 text-center">
                No message selected {threadId}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

export default ThreadDisplay;

"use client";
import React from "react";
import {
  ResizableHandle,
  ResizablePanelGroup,
  ResizablePanel,
} from "@/components/ui/resizable";
import { TooltipProvider } from "@radix-ui/react-tooltip";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AccountSwitcher from "./accountSwitcher";
import { api } from "@/trpc/react";
import Sidebar from "./sidebar";
import ThreadList from "./thread-list"; 
import ThreadDisplay from "./thread-display";
import { SearchBar } from "./searchbar";

type Props = {
  defaultLayout?: number[];
  navCollapsedSize?: number;
  defaultIsCollapsed?: boolean;
};

const Mail = ({
  defaultLayout = [20, 32, 48],
  navCollapsedSize = 4,
  defaultIsCollapsed = false,
}: Props = {}) => {
  const [isCollapsed, setIsCollapsed] = React.useState(defaultIsCollapsed);

  return (
    <TooltipProvider delayDuration={0}>
      <ResizablePanelGroup
        direction="horizontal"
        onLayout={(sizes: number[]) => {
          console.log(sizes);
        }}
        className="h-full min-h-screen items-stretch"
      >
        <ResizablePanel
          defaultSize={defaultLayout?.[0]}
          collapsedSize={navCollapsedSize}
          collapsible={true}
          onCollapse={() => setIsCollapsed(true)}
          onExpand={() => setIsCollapsed(false)}
          minSize={15}
          maxSize={40}
          onResize={() => {
            console.log("resize");
          }}
          className={cn(
            isCollapsed &&
              "min-w-[50px] transition-all duration-300 ease-in-out",
          )}
        >
          <div className="flex h-full flex-1 flex-col">
            <div
              className={cn(
                "flex h-[52px] items-center justify-between",
                isCollapsed ? "h-[52px]" : "px-2",
              )}
            >
              <AccountSwitcher  isCollapsed={isCollapsed}/>
            </div>
            <Separator />
            <Sidebar isCollapsed={isCollapsed}/>
            <div className="flex-1">ask ai</div>
          </div>
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={defaultLayout?.[1]} minSize={30}>
          <Tabs defaultValue="inbox">
            <div className="item-center flex px-4 py-1">
                <h1 className="text-xl font-bold">Inbox</h1>
                <TabsList className="ml-auto">
                    <TabsTrigger value="inbox" className = "text-xinc-600 dark:text-zinc-200">Inbox</TabsTrigger>
                    <TabsTrigger value="sent" className = "text-xinc-600 dark:text-zinc-200">Sent</TabsTrigger>
                    <TabsTrigger value="drafts" className = "text-xinc-600 dark:text-zinc-200">Drafts</TabsTrigger>
                </TabsList>
            </div>
            <Separator />
            <SearchBar/>
            <TabsContent value="inbox">
                <ThreadList />
            </TabsContent>  
          </Tabs>
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={defaultLayout?.[2]} minSize={30}>
          <ThreadDisplay/>
        </ResizablePanel>
      </ResizablePanelGroup>
    </TooltipProvider>
  );
};

export default Mail;

"use client";
import {
  KBarAnimator,
  KBarPortal,
  KBarProvider,
  KBarSearch,
  KBarPositioner,   
} from "kbar";
import RenderResults from "./render-results";
import useAccountSwitching from "./use-account-switching";
// import { useThreads } from "@/hooks/use-threads";
import { useLocalStorage } from "usehooks-ts";
import { useAtom } from "jotai";
import { Priority } from "kbar";
import type { Action } from "kbar";
import useThemeSwitching from "./use-theme-switching";
export default function Kbar({ children }: { children: React.ReactNode }) {
  const [_, setTab] = useLocalStorage(`normalhuman-tab`, "inbox");
  const [done, setDone] = useLocalStorage("normalhuman-done", false);

  const actions: Action[] = [
    {
      id: "inboxAction",
      name: "Inbox",
      shortcut: ["g", "i"],
      keywords: "inbox",
      section: "Navigation",
      subtitle: "View your inbox",
      perform: () => {
        setTab("inbox");
      },
    },
    {
      id: "draftsAction",
      name: "Drafts",
      shortcut: ["g", "d"],
      keywords: "drafts",
      priority: Priority.HIGH,
      subtitle: "View your drafts",
      section: "Navigation",
      perform: () => {
        setTab("drafts");
      },
    },
    {
      id: "sentAction",
      name: "Sent",
      shortcut: ["g", "s"],
      keywords: "sent",
      section: "Navigation",
      subtitle: "View the sent",
      perform: () => {
        setTab("sent");
      },
    },
    {
      id: "pendingAction",
      name: "See done",
      shortcut: ["g", "o"],
      keywords: "done",
      section: "Navigation",
      subtitle: "View the done emails",
      perform: () => {
        setDone(true);
      },
    },
    {
      id: "doneAction",
      name: "See Pending",
      shortcut: ["g", "u"],
      keywords: "pending, undone, not done",
      section: "Navigation",
      subtitle: "View the pending emails",
      perform: () => {
        setDone(false);
      },
    },
  ];

  return (
    <KBarProvider actions={actions}>
      <ActualComponent>{children}</ActualComponent>
    </KBarProvider>
  );
}
const ActualComponent = ({ children }: { children: React.ReactNode }) => {
    
    useAccountSwitching();
   useThemeSwitching()  ;

  return (
    <>
      <KBarPortal>
        <KBarPositioner className="scrollbar-hide fixed inset-0 z-[99999] bg-black/40 !p-0 backdrop-blur-sm dark:bg-black/60">
          <KBarAnimator className="text-foreground relative !mt-64 w-full max-w-[600px] !-translate-y-12 overflow-hidden rounded-lg border bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200">
            <div className="bg-white dark:bg-gray-800">
              <div className="border-x-0 border-b border-gray-200 dark:border-gray-700">
                <KBarSearch 
                  className="w-full border-none bg-white px-6 py-4 text-lg outline-none focus:ring-0 focus:ring-offset-0 focus:outline-none dark:bg-gray-800 dark:text-white"
                  placeholder="Type a command or search..."
                />
              </div>
              <div className="bg-white dark:bg-gray-800">
                <RenderResults />
              </div>
            </div>
          </KBarAnimator>
        </KBarPositioner>
      </KBarPortal>
      {children}
    </>
  );
};
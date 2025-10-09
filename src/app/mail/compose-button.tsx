import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { PencilIcon } from "lucide-react";
import EmailEditor from "./email-editor";
import React, { useCallback, useState } from "react";
import useThreads from "@/hooks/use-threads";
import { toast } from "sonner";
import { api } from "@/trpc/react";

const ComposeButton = () => {
  const [toValue, setToValue] = useState<{ label: string; value: string }[]>(
    [],
  );
  const [ccValue, setCcValue] = useState<{ label: string; value: string }[]>(
    [],
  );
  const [subject, setSubject] = useState("");
  const { account, threadId, accountId } = useThreads();
  const sendEmail = api.account.sendEmail.useMutation();
  const handleSend = async (value: string) => {
    if (!account) return;
    sendEmail.mutate(
      {
        accountId: accountId,
        threadId: threadId || "",
        body: value,
        subject: subject,
        from: {
          name: account.name ?? "",
          address: account.email,
        },
        to: toValue.map((to) => ({
          name: to?.label ?? "",
          address: to?.value ?? "",
        })),
        cc: ccValue.map((cc) => ({
          name: cc.label,
          address: cc.value,
        })),
      },
      {
        onSuccess: () => {
          toast.success("Email sent successfully");
        },
        onError: () => {
          console.error("Failed to send email");
          toast.error("Failed to send email");
        },
      },
    );
  };

  return (
    <Drawer>
      <DrawerTrigger asChild>
        <Button>
          <PencilIcon className="mr-2 h-4 w-4" />
          Compose
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Compose</DrawerTitle>
          <DrawerDescription>Send a new email</DrawerDescription>
        </DrawerHeader>
        <EmailEditor
          toValue={toValue}
          setToValue={setToValue}
          ccValue={ccValue}
          setCcValue={setCcValue}
          subject={subject}
          setSubject={setSubject}
          isSending={false}
          handleSend={handleSend}
          defaultToolbarExpanded={true}
        />
      </DrawerContent>
    </Drawer>
  );
};

export default ComposeButton;

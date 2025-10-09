'use client'
import React, { useEffect, useState } from 'react'
import EmailEditor from './email-editor'
import { api, type RouterOutputs } from '@/trpc/react'
import useThreads from '@/hooks/use-threads'
import { toast } from 'sonner'

const ReplyBox = () => {
  const {threadId} = useThreads();
  const { accountId } = useThreads();
  const { data: replyDetails } = api.account.getReplyDetails.useQuery({
    accountId: accountId,
    threadId: threadId || "",
  });
  if (!replyDetails) return <></>;
  return <Component replyDetails={replyDetails} />;
};


const Component = ({replyDetails}: {replyDetails: RouterOutputs['account']['getReplyDetails']}) => {
 const { threadId, accountId, account } = useThreads();

 const [subject, setSubject] = React.useState(
   replyDetails.subject.startsWith("Re:")
     ? replyDetails.subject
     : `Re: ${replyDetails.subject}`,
 );

 const [toValues, setToValues] = React.useState<
   { label: string; value: string }[]
 >(
   replyDetails.to.map((to) => ({
     label: to.address ?? to.name,
     value: to.address,
   })) || [],
 );
 const [ccValues, setCcValues] = React.useState<
   { label: string; value: string }[]
 >(
   replyDetails.cc.map((cc) => ({
     label: cc.address ?? cc.name,
     value: cc.address,
   })) || [],
 );

 React.useEffect(() => {
   if (!replyDetails || !threadId) return;

   if (!replyDetails.subject.startsWith("Re:")) {
     setSubject(`Re: ${replyDetails.subject}`);
   }
   setToValues(
     replyDetails.to.map((to) => ({
       label: to.address ?? to.name,
       value: to.address,
     })),
   );
   setCcValues(
     replyDetails.cc.map((cc) => ({
       label: cc.address ?? cc.name,
       value: cc.address,
     })),
   );
 }, [replyDetails, threadId]);

const sendEmail = api.account.sendEmail.useMutation();

const handleSend = async (value: string) => {
    console.log(value);

    if (!replyDetails || !threadId || !account) {
      console.error("Missing required data: replyDetails, threadId, or account information");
      return;
    }

    const toRecipients = (replyDetails.to || []).map((to) => ({
      name: to?.name ?? "",
      address: to?.address ?? "",
    }));

    sendEmail.mutate({
      accountId: accountId,
      threadId: threadId,
      body: value,
      subject: subject,
      from: {
        name: account.name ?? "",
        address: account.email
      },
      to: toRecipients,
      cc: ccValues.map((cc) => ({
        name: cc.label,
        address: cc.value,
      })),
    }, {
      onSuccess: () => {
        toast.success("Email sent successfully");
      },
      onError: () => {
        console.error("Failed to send email");
        toast.error("Failed to send email");
      },
    });
    }

  return (
    <div>
        <EmailEditor 
              subject={subject}
              toValue={toValues}
              ccValue={ccValues}
              setSubject={setSubject}
              setToValue={setToValues}
              setCcValue={setCcValues}
              isSending={false}
              handleSend={handleSend} 
              defaultToolbarExpanded={false}       
        />
    </div>
  );
};

export default ReplyBox
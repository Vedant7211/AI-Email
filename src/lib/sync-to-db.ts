import type { EmailAddress, EmailAttachment, EmailMessage } from "@/types";
import pLimit from "p-limit";
import { db } from "@/server/db";
import { OramaClient } from "./orama";
import { getEmbeddings } from "./embedding";
import TurndownService from "turndown";

const turndown = new TurndownService();

export async function syncEmailsToDatabase(
  emails: EmailMessage[],
  accountId: string,
) {
  console.log(
    `🔄 Syncing ${emails.length} emails to database for account: ${accountId}`,
  );
  const limit = pLimit(100);

  const orama = new OramaClient(accountId);
  try {
    await orama.init();
    console.log(`✅ Orama index initialized for account: ${accountId}`);
  } catch (error) {
    console.error("❌ Failed to initialize Orama index:", error);
    throw error;
  }

  try {
    let indexedCount = 0;
    for (const email of emails) {
      const body = turndown.turndown(email.body ?? email.bodySnippet ?? "");
      const embedding = await getEmbeddings(body);
      try {
        await orama.insert({
          subject: email.subject,
          body: email.body,
          rawBody: email.bodySnippet,
          from: email.from.address,
          to: email.to.map((to) => to.address),
          sentAt: email.sentAt.toLocaleString(),
          threadId: email.threadId,
          embedding,
        });
        indexedCount++;
      } catch (indexError) {
        console.error(`❌ Failed to index email ${email.id}:`, indexError);
      }

      await upsertEmail(email, accountId, indexedCount);
    }

    const totalDocs = await orama.getDocumentCount();
    console.log(
      `✅ Sync completed. Indexed ${indexedCount}/${emails.length} emails. Total documents in index: ${totalDocs}`,
    );
  } catch (error) {
    console.error("❌ Error syncing emails to database:", error);
    throw error;
  }
}

async function upsertEmail(
  email: EmailMessage,
  accountId: string,
  index: number,
) {
  try {
    let emailLabelType: "inbox" | "sent" | "draft" = "inbox";

    // Debug logging to see what labels we're getting
    console.log(
      `Email ${index}: Subject: "${email.subject}", SysLabels:`,
      email.sysLabels,
    );

    if (
      email.sysLabels.includes("inbox") ||
      email.sysLabels.includes("important")
    ) {
      emailLabelType = "inbox";
    } else if (email.sysLabels.includes("sent")) {
      emailLabelType = "sent";
    } else if (email.sysLabels.includes("draft")) {
      emailLabelType = "draft";
    } else {
      // If no matching labels, let's see what we have
      console.log(
        `Email with unrecognized labels: ${email.subject}`,
        email.sysLabels,
      );
      // Don't default to inbox for emails without clear labels
      if (email.sysLabels.length > 0) {
        // Check for common sent folder labels
        if (
          email.sysLabels.some((label) => label.toLowerCase().includes("sent"))
        ) {
          emailLabelType = "sent";
        } else if (
          email.sysLabels.some((label) => label.toLowerCase().includes("draft"))
        ) {
          emailLabelType = "draft";
        }
      }
    }

    console.log(`Email ${index}: Final label type: ${emailLabelType}`);

    const addressesToUpsert = new Map();
    for (const address of [
      email.from,
      ...email.to,
      ...email.cc,
      ...email.bcc,
      ...email.replyTo,
    ]) {
      addressesToUpsert.set(address.address, address);
    }

    const upsertedAddresses: (Awaited<
      ReturnType<typeof upsertEmailAddress>
    > | null)[] = [];

    for (const address of addressesToUpsert.values()) {
      const upsertedAddress = await upsertEmailAddress(address, accountId);
      upsertedAddresses.push(upsertedAddress);
    }

    const addressMap = new Map(
      upsertedAddresses
        .filter(Boolean)
        .map((address) => [address!.address, address]),
    );

    const fromAddress = addressMap.get(email.from.address);
    if (!fromAddress) {
      console.log("From address not found", email.bodySnippet);
      return;
    }

    const toAddresses = email.to
      .map((address) => addressMap.get(address.address))
      .filter((a) => a !== null && a !== undefined);
    const ccAddresses = email.cc
      .map((address) => addressMap.get(address.address))
      .filter((a) => a !== null && a !== undefined);
    const bccAddresses = email.bcc
      .map((address) => addressMap.get(address.address))
      .filter((a) => a !== null && a !== undefined);
    const replyToAddresses = email.replyTo
      .map((address) => addressMap.get(address.address))
      .filter((a) => a !== null && a !== undefined);

    // Debug logging
    console.log("Address counts:", {
      to: toAddresses.length,
      cc: ccAddresses.length,
      bcc: bccAddresses.length,
      replyTo: replyToAddresses.length,
    });

    // Build participant IDs safely
    const participantIds = [
      fromAddress.id,
      ...toAddresses.filter((a) => a && a.id).map((a) => a.id),
      ...ccAddresses.filter((a) => a && a.id).map((a) => a.id),
      ...bccAddresses.filter((a) => a && a.id).map((a) => a.id),
    ];
    const uniqueParticipantIds = [...new Set(participantIds)];

    const thread = await db.thread.upsert({
      where: { id: email.threadId },
      update: {
        subject: email.subject,
        accountId,
        lastMessageDate: new Date(email.sentAt),
        done: false,
        participantIds: uniqueParticipantIds,
      },
      create: {
        id: email.threadId,
        accountId,
        subject: email.subject,
        done: false,
        draftStatus: emailLabelType === "draft",
        inboxStatus: emailLabelType === "inbox",
        sentStatus: emailLabelType === "sent",
        lastMessageDate: new Date(email.sentAt),
        participantIds: uniqueParticipantIds,
      },
    });

    await db.email.upsert({
      where: { id: email.id },
      update: {
        threadId: thread.id,
        createdTime: new Date(email.createdTime),
        lastModifiedTime: new Date(),
        sentAt: new Date(email.sentAt),
        receivedAt: new Date(email.receivedAt),
        internetMessageId: email.internetMessageId,
        subject: email.subject,
        sysLabels: email.sysLabels,
        keywords: email.keywords,
        sysClassifications: email.sysClassifications,
        sensitivity: email.sensitivity,
        meetingMessageMethod: email.meetingMessageMethod,
        fromId: fromAddress.id,
        to: {
          set: toAddresses.filter((a) => a && a.id).map((a) => ({ id: a.id })),
        },
        cc: {
          set: ccAddresses.filter((a) => a && a.id).map((a) => ({ id: a.id })),
        },
        bcc: {
          set: bccAddresses.filter((a) => a && a.id).map((a) => ({ id: a.id })),
        },
        replyTo: {
          set: replyToAddresses
            .filter((a) => a && a.id)
            .map((a) => ({ id: a.id })),
        },
        hasAttachments: email.hasAttachments,
        internetHeaders: email.internetHeaders as any,
        body: email.body,
        bodySnippet: email.bodySnippet,
        inReplyTo: email.inReplyTo,
        references: email.references,
        threadIndex: email.threadIndex,
        nativeProperties: email.nativeProperties as any,
        folderId: email.folderId,
        omitted: email.omitted,
        emailLabel: emailLabelType,
      },
      create: {
        id: email.id,
        emailLabel: emailLabelType,
        threadId: thread.id,
        createdTime: new Date(email.createdTime),
        lastModifiedTime: new Date(),
        sentAt: new Date(email.sentAt),
        receivedAt: new Date(email.receivedAt),
        internetMessageId: email.internetMessageId,
        subject: email.subject,
        sysLabels: email.sysLabels,
        internetHeaders: email.internetHeaders as any,
        keywords: email.keywords,
        sysClassifications: email.sysClassifications,
        sensitivity: email.sensitivity,
        meetingMessageMethod: email.meetingMessageMethod,
        fromId: fromAddress.id,
        to: {
          connect: toAddresses
            .filter((a) => a && a.id)
            .map((a) => ({ id: a.id })),
        },
        cc: {
          connect: ccAddresses
            .filter((a) => a && a.id)
            .map((a) => ({ id: a.id })),
        },
        bcc: {
          connect: bccAddresses
            .filter((a) => a && a.id)
            .map((a) => ({ id: a.id })),
        },
        replyTo: {
          connect: replyToAddresses
            .filter((a) => a && a.id)
            .map((a) => ({ id: a.id })),
        },
        hasAttachments: email.hasAttachments,
        body: email.body,
        bodySnippet: email.bodySnippet,
        inReplyTo: email.inReplyTo,
        references: email.references,
        threadIndex: email.threadIndex,
        nativeProperties: email.nativeProperties as any,
        folderId: email.folderId,
        omitted: email.omitted,
      },
    });

    const threadEmails = await db.email.findMany({
      where: { threadId: thread.id },
      orderBy: { receivedAt: "asc" },
    });

    let threadFolderType = "sent";
    for (const threadEmail of threadEmails) {
      if (threadEmail.emailLabel === "inbox") {
        threadFolderType = "inbox";
        break; // If any email is in inbox, the whole thread is in inbox
      } else if (threadEmail.emailLabel === "draft") {
        threadFolderType = "draft"; // Set to draft, but continue checking for inbox
      }
    }
    await db.thread.update({
      where: { id: thread.id },
      data: {
        draftStatus: threadFolderType === "draft",
        inboxStatus: threadFolderType === "inbox",
        sentStatus: threadFolderType === "sent",
      },
    });

    // 4. Upsert Attachments
    for (const attachment of email.attachments) {
      await upsertAttachment(email.id, attachment);
    }
  } catch (error) {
    console.error("Error upserting email", error);
  }
}

async function upsertAttachment(emailId: string, attachment: EmailAttachment) {
  try {
    await db.emailAttachment.upsert({
      where: { id: attachment.id ?? "" },
      update: {
        name: attachment.name,
        mimeType: attachment.mimeType,
        size: attachment.size,
        inline: attachment.inline,
        contentId: attachment.contentId,
        content: attachment.content,
        contentLocation: attachment.contentLocation,
      },
      create: {
        id: attachment.id,
        emailId,
        name: attachment.name,
        mimeType: attachment.mimeType,
        size: attachment.size,
        inline: attachment.inline,
        contentId: attachment.contentId,
        content: attachment.content,
        contentLocation: attachment.contentLocation,
      },
    });
  } catch (error) {
    console.log(`Failed to upsert attachment for email ${emailId}: ${error}`);
  }
}

async function upsertEmailAddress(address: EmailAddress, accountId: string) {
  try {
    const existingAddress = await db.emailAddress.findUnique({
      where: {
        accountId_address: {
          accountId: accountId,
          address: address.address ?? "",
        },
      },
    });
    if (existingAddress) {
      return await db.emailAddress.update({
        where: { id: existingAddress.id },
        data: {
          name: address.name,
          raw: address.raw,
        },
      });
    } else {
      return await db.emailAddress.create({
        data: {
          address: address.address ?? "",
          name: address.name,
          raw: address.raw,
          accountId,
        },
      });
    }
  } catch (error) {
    console.error("Error upserting email address", error);
  }
}

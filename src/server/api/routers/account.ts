import {
  createTRPCRouter,
  publicProcedure,
  privateProcedure,
} from "@/server/api/trpc";
import { Prisma } from "@prisma/client";
import { db } from "@/server/db";
import { z } from "zod";
import { emailAddressSchema } from "@/types";
import { Account } from "@/lib/account";
import { OramaClient } from "@/lib/orama";

export const authorizeAccount = async (accountId: string, userId: string ,) => {
  if (!accountId || accountId.trim() === "") {
    throw new Error("Account ID is required");
  }
  
  const account = await db.account.findFirst({
    where: {
      id: accountId,
      userId: userId,
    },
    select: {
      id: true,
      email: true,
      name: true,
      accessToken: true,
    },
  });
  if (!account) {
    console.log(`Account not found: accountId=${accountId}, userId=${userId}`);
    throw new Error("Account not found or access denied");
  }
  return account;
};

export const accountRouter = createTRPCRouter({
  checkTokenValidity: privateProcedure
    .input(z.object({ accountId: z.string() }))
    .query(async ({ ctx, input }) => {
      const account = await authorizeAccount(input.accountId, ctx.auth.userId);
      
      if (!account.accessToken) {
        return { valid: false, reason: "No token found" };
      }
      
      try {
        const acc = new Account(account.accessToken);
        const isValid = await acc.validateToken();
        return { valid: isValid };
      } catch (error) {
        return { valid: false, reason: "Token validation failed" };
      }
    }),
  getAccounts: privateProcedure.query(async ({ ctx }) => {
    return ctx.db.account.findMany({
      where: {
        userId: ctx.auth.userId,
      },
      select: {
        id: true,
        email: true,
        name: true,
      },
    });
  }),

  getNumThreads: privateProcedure
    .input(z.object({ accountId: z.string(), tab: z.string() }))
    .query(async ({ ctx, input }) => {
      console.log("getNumThreads called with:", input);

      const account = await authorizeAccount(input.accountId, ctx.auth.userId);
      console.log("Found account:", account);

      let filter: Prisma.ThreadWhereInput = {};

      if (input.tab === "inbox") {
        filter.inboxStatus = true;
      } else if (input.tab === "sent") {
        filter.sentStatus = true;
      } else if (input.tab === "draft") {
        filter.draftStatus = true;
      }

      console.log("Filter:", filter);

      const count = await ctx.db.thread.count({
        where: {
          accountId: account.id,
          ...filter,
        },
      });

      return count;
    }),

  getThreads: privateProcedure
    .input(
      z.object({
        accountId: z.string(),
        tab: z.string(),
        done: z.boolean(),
      }),
    )
    .query(async ({ ctx, input }) => {
      const account = await authorizeAccount(input.accountId, ctx.auth.userId);
      // Removed automatic sync from read operations - this was causing excessive API calls


      let filter: Prisma.ThreadWhereInput = {};

      if (input.tab === "inbox") {
        filter.inboxStatus = true;
      } else if (input.tab === "sent") {
        filter.sentStatus = true;
      } else if (input.tab === "draft") {
        filter.draftStatus = true;
      }

      filter.done = { equals: input.done };

      return await ctx.db.thread.findMany({
        where: {
          accountId: account.id,
          ...filter,
        },
        include: {
          emails: {
            orderBy: { sentAt: "desc" },
            select: {
              from: true,
              body: true,
              subject: true,
              bodySnippet: true,
              id: true,
              sentAt: true,
              sysLabels: true,
            },
          },
        },
        take: 15,
        orderBy: { lastMessageDate: "desc" },
      });
    }),

  getSuggestions: privateProcedure
    .input(z.object({ accountId: z.string() }))
    .query(async ({ ctx, input }) => {
      const account = await authorizeAccount(input.accountId, ctx.auth.userId);
      return await ctx.db.emailAddress.findMany({
        where: { accountId: account.id },
        select: {
          address: true,
          name: true,
        },
      });
    }),

  getReplyDetails: privateProcedure
    .input(z.object({ accountId: z.string(), threadId: z.string() }))
    .query(async ({ ctx, input }) => {
      const account = await authorizeAccount(input.accountId, ctx.auth.userId);

      const thread = await ctx.db.thread.findUnique({
        where: {
          id: input.threadId,
          accountId: account.id,
        },
        include: {
          emails: {
            orderBy: { sentAt: "desc" },
            select: {
              from: true,
              to: true,
              cc: true,
              bcc: true,
              subject: true,
              sentAt: true,
              internetMessageId: true,
            },
          },
        },
      });

      if (!thread || thread.emails.length === 0) {
        throw new Error("Thread not found");
      }

      const lastExternalEmail = thread.emails.find(
        (email) => email.from.address !== account.email,
      );
      if (!lastExternalEmail) {
        throw new Error("Last email not found");
      }

      return {
        to: [
          lastExternalEmail.from,
          ...lastExternalEmail.to.filter((to) => to.address !== account.email),
        ],
        cc: lastExternalEmail.cc.filter((cc) => cc.address !== account.email),
        bcc: lastExternalEmail.bcc.filter(
          (bcc) => bcc.address !== account.email,
        ),
        subject: lastExternalEmail.subject,
        internetMessageId: lastExternalEmail.internetMessageId,
      };
    }),

    sendEmail: privateProcedure
    .input(z.object({ 
      accountId: z.string(), 
      body: z.string(),
      subject: z.string(),
      to: z.array(emailAddressSchema),
      cc: z.array(emailAddressSchema).optional(),
      bcc: z.array(emailAddressSchema).optional(),
      replyTo: z.array(emailAddressSchema).optional(),
      references: z.array(z.string()).optional(),
      inReplyTo: z.string().optional(),
      threadId: z.string().optional(),
      from: emailAddressSchema,
    }))
    .mutation(async ({ ctx, input }) => {
      const account = await authorizeAccount(input.accountId, ctx.auth.userId);
      
      console.log("Account found:", { 
        id: account.id, 
        email: account.email,
        hasToken: !!account.accessToken,
        tokenLength: account.accessToken?.length 
      });
      
      if (!account.accessToken) {
        throw new Error("No access token found for account. Please re-authenticate.");
      }
      
      try {
        const acc = new Account(account.accessToken);
        const result = await acc.sendEmail({
          from: input.from,
          to: input.to,
          subject: input.subject,
          body: input.body,
          cc: input.cc,
          threadId: input.threadId,
          bcc: input.bcc,
          replyTo: input.replyTo,
          references: input.references,
          inReplyTo: input.inReplyTo,
        });
        
        return result;
      } catch (error) {
        if (error instanceof Error && error.message === "TOKEN_EXPIRED") {
          throw new Error("Your email account authorization has expired. Please reconnect your account in the settings.");
        }
        throw error;
      }
    }),

  syncEmails: privateProcedure
    .input(z.object({ accountId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      console.log(`🔄 Starting sync for account: ${input.accountId}`);
      
      const account = await authorizeAccount(input.accountId, ctx.auth.userId);
      console.log(`✅ Account authorized: ${account.email}`);
      
      const acc = new Account(account.accessToken);
      
      try {
        console.log(`📧 Calling syncEmails...`);
        const result = await acc.syncEmails();
        
        console.log(`✅ Sync completed: ${result.emails.length} emails, deltaToken: ${result.deltaToken?.substring(0, 20)}...`);
        
        return {
          success: true,
          emailCount: result.emails.length,
          deltaToken: result.deltaToken,
        };
      } catch (error) {
        console.error("❌ Sync error:", error);
        throw new Error(`Failed to sync emails: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }),

    searchEmails: privateProcedure
    .input(z.object({ accountId: z.string(), query: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const account = await authorizeAccount(input.accountId, ctx.auth.userId);
      const orama = new OramaClient(input.accountId);
      await orama.init();
      console.log('Searching for:', input.query);
      const results = await orama.search({term: input.query});
      console.log('Search results:', results);
      console.log('Number of hits:', results.hits?.length || 0);
      return results;
    }),
    

  debugAccount: privateProcedure
    .input(z.object({ accountId: z.string() }))
    .query(async ({ ctx, input }) => {
      const account = await authorizeAccount(input.accountId, ctx.auth.userId);
      
      // Check Orama index status
      let indexStatus = "unknown";
      let documentCount = 0;
      try {
        const orama = new OramaClient(account.id);
        await orama.init();
        documentCount = await orama.getDocumentCount();
        indexStatus = documentCount > 0 ? "populated" : "empty";
      } catch (error) {
        indexStatus = "error";
      }
      
      return {
        accountId: account.id,
        email: account.email,
        hasAccessToken: !!account.accessToken,
        hasDeltaToken: !!account.nextDeltaToken,
        deltaTokenPreview: account.nextDeltaToken?.substring(0, 20) + "...",
        hasBinaryIndex: !!account.binaryIndex,
        indexStatus,
        documentCount,
      };
    }),

  rebuildSearchIndex: privateProcedure
    .input(z.object({ accountId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const account = await authorizeAccount(input.accountId, ctx.auth.userId);
      
      try {
        const orama = new OramaClient(account.id);
        const documentCount = await orama.rebuildIndex();
        
        return {
          success: true,
          message: `Search index rebuilt successfully with ${documentCount} documents`,
          documentCount,
        };
      } catch (error) {
        console.error("❌ Failed to rebuild search index:", error);
        throw new Error(`Failed to rebuild search index: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    })
});

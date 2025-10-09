import axios from "axios";
import type {
  EmailAddress,
  EmailMessage,
  SyncResponse,
  SyncUpdatedResponse,
} from "@/types";
import { db } from "@/server/db";
import { syncEmailsToDatabase } from "./sync-to-db";

// Global sync lock to prevent concurrent syncs
const syncLocks = new Map<string, Promise<any>>();
// Track last sync times to prevent too frequent syncs
const lastSyncTimes = new Map<string, number>();

export class Account {
  private token: string;
  private accountId?: string;

  constructor(token: string, accountId?: string) {
    if (!token || token.trim() === "") {
      throw new Error("Invalid or empty access token provided");
    }
    this.token = token;
    this.accountId = accountId;
  }

  async validateToken(): Promise<boolean> {
    try {
      const response = await axios.get("https://api.aurinko.io/v1/account", {
        headers: {
          Authorization: `Bearer ${this.token}`,
        },
      });
      return response.status === 200;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        return false;
      }
      throw error;
    }
  }

  private async startSync(retryCount = 0): Promise<SyncResponse> {
    try {
      const response = await axios.post<SyncResponse>(
        "https://api.aurinko.io/v1/email/sync",
        {
          daysWithin: 1,
          bodyType: "html",
        },
        {
          headers: {
            Authorization: `Bearer ${this.token}`,
          },
        },
      );

      if (response.status !== 200) {
        throw new Error("Failed to start sync");
      }

      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 429) {
        // Rate limited - wait and retry with more aggressive backoff
        if (retryCount < 5) {
          const waitTime = Math.min(Math.pow(2, retryCount) * 10000, 300000);
          console.log(
            `Rate limited on startSync. Waiting ${waitTime}ms before retry ${retryCount + 1}/5`,
          );
          await new Promise((resolve) => setTimeout(resolve, waitTime));
          return this.startSync(retryCount + 1);
        } else {
          console.error("Max retries exceeded on startSync due to rate limiting.");
          throw new Error("Rate limit exceeded on startSync after maximum retries");
        }
      }

      console.error("Error starting sync:", error);
      if (axios.isAxiosError(error)) {
        console.error("Response data:", error.response?.data);
        console.error("Response status:", error.response?.status);
      }
      throw error;
    }
  }

  private async getUpdatedEmails(
    deltaToken?: string,
    pageToken?: string,
    retryCount = 0,
  ): Promise<SyncUpdatedResponse> {
    let params: Record<string, string> = {};
    if (deltaToken) {
      params.deltaToken = deltaToken;
    }
    if (pageToken) {
      params.pageToken = pageToken;
    }

    console.log("Making getUpdatedEmails request with params:", params);

    try {
      const response = await axios.get<SyncUpdatedResponse>(
        "https://api.aurinko.io/v1/email/sync/updated",
        {
          headers: {
            Authorization: `Bearer ${this.token}`,
          },
          params,
        },
      );
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 429) {
        // Rate limited - wait and retry with more aggressive backoff
        if (retryCount < 5) { // Increased retry attempts
          // More aggressive exponential backoff: 10s, 30s, 60s, 120s, 300s
          const waitTime = Math.min(Math.pow(2, retryCount) * 10000, 300000);
          console.log(
            `Rate limited. Waiting ${waitTime}ms before retry ${retryCount + 1}/5`,
          );
          await new Promise((resolve) => setTimeout(resolve, waitTime));
          return this.getUpdatedEmails(deltaToken, pageToken, retryCount + 1);
        } else {
          console.error("Max retries exceeded due to rate limiting. Stopping sync.");
          throw new Error("Rate limit exceeded after maximum retries");
        }
      }

      console.error("Error getting updated emails:", error);
      if (axios.isAxiosError(error)) {
        console.error("Response data:", error.response?.data);
        console.error("Response status:", error.response?.status);
        console.error("Request params:", params);
        console.error("Request headers:", { Authorization: `Bearer ${this.token.substring(0, 10)}...` });
        
        // If it's a 400 error with invalid delta token, try to recover
        if (error.response?.status === 400 && deltaToken && !pageToken) {
          console.log("400 error with delta token, might be expired. Consider re-initializing sync.");
          // You might want to trigger a fresh sync here
        }
      }
      throw error;
    }
  }

  async performInitialSync() {
    console.log(`🚀 performInitialSync called!`);
    try {
      let syncResponse = await this.startSync();
      while (!syncResponse.ready) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        syncResponse = await this.startSync();
      }
      
      console.log(`🔍 Full syncResponse:`, JSON.stringify(syncResponse, null, 2));
      
      let StoredDeltaToken = syncResponse.syncUpdatedToken;
      console.log(`🔍 Initial syncResponse.syncUpdatedToken: ${StoredDeltaToken ? StoredDeltaToken.substring(0, 20) + '...' : 'UNDEFINED'}`);

      let updatedResponse = await this.getUpdatedEmails(
        syncResponse.syncUpdatedToken,
      );
      
      console.log(`🔍 Full updatedResponse:`, JSON.stringify(updatedResponse, null, 2));
      
      console.log(`🔍 updatedResponse.nextDeltaToken: ${updatedResponse.nextDeltaToken ? updatedResponse.nextDeltaToken.substring(0, 20) + '...' : 'UNDEFINED'}`);
      console.log(`🔍 updatedResponse.records length: ${updatedResponse.records?.length || 0}`);

      if (updatedResponse.nextDeltaToken) {
        StoredDeltaToken = updatedResponse.nextDeltaToken;
        console.log(`🔄 Updated StoredDeltaToken to: ${StoredDeltaToken.substring(0, 20)}...`);
      }

      let allEmails: EmailMessage[] = updatedResponse.records;

      // Limit pagination to avoid quota issues
      let pageCount = 0;
      const maxPages = 10; // Limit to 10 pages for initial sync

      while (updatedResponse.nextPageToken && pageCount < maxPages) {
        // Add a longer delay to avoid hitting rate limits
        await new Promise((resolve) => setTimeout(resolve, 2000));
        updatedResponse = await this.getUpdatedEmails(
          undefined,
          updatedResponse.nextPageToken,
        );
        allEmails = allEmails.concat(updatedResponse.records);
        if (updatedResponse.nextDeltaToken) {
          StoredDeltaToken = updatedResponse.nextDeltaToken;
        }
        pageCount++;
      }

      if (pageCount >= maxPages && updatedResponse.nextPageToken) {
        console.log(
          `Reached maximum pages (${maxPages}). Remaining emails will be synced in subsequent runs.`,
        );
      }
      console.log(allEmails);
      console.log(syncResponse);
      console.log(syncResponse.syncUpdatedToken);
      
      // Save the delta token to database for future syncs
      console.log(`🔍 About to save delta token: ${StoredDeltaToken?.substring(0, 20)}...`);
      console.log(`🔍 Using access token: ${this.token.substring(0, 20)}...`);
      
      const updateResult = await db.account.update({
        where: {
          accessToken: this.token,
        },
        data: {
          nextDeltaToken: StoredDeltaToken,
        },
      });
      
      console.log(`💾 Successfully saved delta token to database!`);
      console.log(`💾 Updated account ID: ${updateResult.id}`);
      console.log(`💾 Saved delta token: ${updateResult.nextDeltaToken?.substring(0, 20)}...`);
      
      // Sync emails to database
      try {
        const account = await db.account.findUnique({
          where: {
            accessToken: this.token,
          },
        });
        if (account) {
          await syncEmailsToDatabase(allEmails, account.id);
        }
      } catch (error) {
        console.error("Error syncing emails to database during initial sync", error);
      }
      
      // Update last sync time
      lastSyncTimes.set(this.token, Date.now());
      
      return {
        emails: allEmails,
        deltaToken: StoredDeltaToken,
      };
    } catch (error) {
      console.error(error);
      throw new Error("Failed to perform initial sync");
    }
  }

  async syncEmails() {
    // Check if sync is already in progress for this token
    const lockKey = this.token;
    if (syncLocks.has(lockKey)) {
      console.log("Sync already in progress for this account, waiting...");
      return syncLocks.get(lockKey);
    }

    const syncPromise = this._performSync();
    syncLocks.set(lockKey, syncPromise);
    
    try {
      const result = await syncPromise;
      return result;
    } finally {
      syncLocks.delete(lockKey);
    }
  }

  private async _performSync() {
    const account = await db.account.findUnique({
      where: {
        accessToken: this.token,
      },
    });
    if (!account) {
      throw new Error("Account not found");
    }

    // Check if we've synced too recently (within last 2 seconds) - very short for testing
    const lastSyncTime = lastSyncTimes.get(this.token);
    const minSyncInterval = 2000; // 2 seconds for testing
    
    if (lastSyncTime) {
      const timeSinceLastSync = Date.now() - lastSyncTime;
      if (timeSinceLastSync < minSyncInterval) {
        console.log(`⏳ Skipping sync - last sync was ${timeSinceLastSync}ms ago (minimum: ${minSyncInterval}ms)`);
        return { emails: [], deltaToken: account.nextDeltaToken };
      }
    }
    
    console.log(`🚀 Starting sync process...`);

    console.log(`🔍 Account found: ${account.id}`);
    console.log(`🔍 Current delta token in DB: ${account.nextDeltaToken ? account.nextDeltaToken.substring(0, 20) + '...' : 'NULL'}`);
    
    if (!account.nextDeltaToken) {
      console.log("⚠️ No delta token found, performing initial sync instead");
      const result = await this.performInitialSync();
      lastSyncTimes.set(this.token, Date.now());
      return result;
    }
    
    console.log(`🎯 Using existing deltaToken: ${account.nextDeltaToken.substring(0, 20)}...`);
    
    try {
      console.log(`📡 Getting updated emails with deltaToken: ${account.nextDeltaToken?.substring(0, 20)}...`);
      let updatedResponse = await this.getUpdatedEmails(account.nextDeltaToken);
      let allEmails: EmailMessage[] = updatedResponse.records;
      
      console.log(`📬 Found ${allEmails.length} emails in first batch`);

      let storedDeltaToken = account.nextDeltaToken;

      if (updatedResponse.nextDeltaToken) {
        storedDeltaToken = updatedResponse.nextDeltaToken;
        console.log(`🔄 New deltaToken received: ${storedDeltaToken.substring(0, 20)}...`);
      }

      while (updatedResponse.nextPageToken) {
        // Add small delay between pagination requests
        await new Promise((resolve) => setTimeout(resolve, 1000));
        
        updatedResponse = await this.getUpdatedEmails(
          updatedResponse.nextPageToken,
        );
        allEmails = allEmails.concat(updatedResponse.records);
        if (updatedResponse.nextDeltaToken) {
          storedDeltaToken = updatedResponse.nextDeltaToken;
        }
      }

      try {
        await syncEmailsToDatabase(allEmails, account.id);
      } catch (error) {
        console.error("Error syncing emails to database", error);
      }
      
      await db.account.update({
        where: {
          accessToken: this.token,
        },
        data: {
          nextDeltaToken: storedDeltaToken,
        },
      });

      // Update last sync time
      lastSyncTimes.set(this.token, Date.now());

      return {
        emails: allEmails,
        deltaToken: storedDeltaToken,
      };
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 400) {
        console.log("Delta token expired or invalid, performing fresh initial sync");
        // Clear the invalid delta token
        await db.account.update({
          where: {
            accessToken: this.token,
          },
          data: {
            nextDeltaToken: null,
          },
        });
        // Perform initial sync instead
        const result = await this.performInitialSync();
        // Update last sync time after recovery
        lastSyncTimes.set(this.token, Date.now());
        return result;
      }
      throw error;
    }
  }

  async sendEmail({
    from,
    to,
    subject,
    body,
    cc,
    threadId,
    bcc,
    replyTo,
    references,
    inReplyTo,
  }: {
    from: EmailAddress;
    to: EmailAddress[];
    subject?: string;
    body: string;
    cc?: EmailAddress[];
    threadId?: string;
    bcc?: EmailAddress[];
    replyTo?: EmailAddress[];
    references?: string[];
    inReplyTo?: string;
  }) {
    try {
      const emailData = {
        from,
        to,
        subject,
        body,
        ...(cc && { cc }),
        ...(threadId && { threadId }),
        ...(bcc && { bcc }),
        ...(replyTo && { replyTo }),
        ...(references && { references }),
        ...(inReplyTo && { inReplyTo }),
      };

      console.log("Email data being sent:", JSON.stringify(emailData, null, 2));

      const response = await axios.post(
        "https://api.aurinko.io/v1/email/messages",
        emailData,
        {
          params: {
            returnIds: true,
          },
          headers: {
            Authorization: `Bearer ${this.token}`,
          },
        },
      );

      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        console.error("HTTP Status:", error.response?.status);
        console.error("Response data:", error.response?.data);
        console.error("Request headers:", error.config?.headers);

        if (error.response?.status === 401) {
          const errorData = error.response?.data;
          if (errorData?.code === "token.dead") {
            throw new Error("TOKEN_EXPIRED");
          }
          console.error(
            "Authentication failed. Token might be invalid or expired.",
          );
          console.error(
            "Token being used:",
            this.token ? `${this.token.substring(0, 10)}...` : "No token",
          );
        }
      }
      console.error("Full error:", error);
      throw new Error(
        `Failed to send email: ${error.response?.status || "Unknown error"}`,
      );
    }
  }
}

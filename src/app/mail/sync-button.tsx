"use client";

import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";
import { api } from "@/trpc/react";
import { useState } from "react";
import useThreads from "@/hooks/use-threads";

export function SyncButton() {
  const { accountId } = useThreads(); // Use validated accountId
  const [isLoading, setIsLoading] = useState(false);
  
  // Get query client to invalidate caches
  const utils = api.useUtils();
  
  // Debug query to check account status
  const { data: debugInfo, refetch: refetchDebug } = api.account.debugAccount.useQuery(
    { accountId },
    { enabled: !!accountId }
  );

  const rebuildIndexMutation = api.account.rebuildSearchIndex.useMutation({
    onSuccess: (data) => {
      console.log(`✅ Index rebuilt: ${data.message}`);
      alert(data.message);
      refetchDebug();
    },
    onError: (error) => {
      console.error("❌ Index rebuild failed:", error.message);
      alert(`Index rebuild failed: ${error.message}`);
    },
  });
  
  const syncMutation = api.account.syncEmails.useMutation({
    onSuccess: async (data) => {
      console.log(`✅ Sync completed: ${data.emailCount} emails synced`);
      
      // Invalidate and refetch all thread-related queries to show new emails
      await utils.account.getThreads.invalidate();
      await utils.account.getNumThreads.invalidate();
      
      alert(`Sync completed! ${data.emailCount} emails synced.`);
    },
    onError: (error) => {
      console.error("❌ Sync failed:", error.message);
      alert(`Sync failed: ${error.message}`);
    },
    onSettled: () => {
      setIsLoading(false);
    }
  });

  const handleSync = async () => {
    if (!accountId) {
      console.error("No account selected");
      return;
    }
    
    console.log("🔍 Debug info:", debugInfo);
    console.log("🚀 Starting sync for account:", accountId);
    
    setIsLoading(true);
    syncMutation.mutate({ accountId });
  };

  const handleRebuildIndex = async () => {
    if (!accountId) {
      console.error("No account selected");
      return;
    }
    
    if (confirm("Are you sure you want to rebuild the search index? This may take a few minutes.")) {
      rebuildIndexMutation.mutate({ accountId });
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <div className="flex gap-1">
        <Button
          variant="outline"
          size="sm"
          onClick={handleSync}
          disabled={isLoading || !accountId}
          className="flex items-center gap-2"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          {isLoading ? 'Syncing...' : 'Sync'}
        </Button>
        
        {debugInfo && debugInfo.indexStatus !== "populated" && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleRebuildIndex}
            disabled={rebuildIndexMutation.isPending || !accountId}
            className="flex items-center gap-2"
            title="Rebuild search index"
          >
            🔍
          </Button>
        )}
      </div>
      
      {debugInfo && (
        <div className="text-xs text-muted-foreground space-y-1">
          <div>{debugInfo.hasDeltaToken ? '✅ Ready' : '⚠️ No token'}</div>
          <div>
            Index: {debugInfo.indexStatus === "populated" ? `✅ ${debugInfo.documentCount} docs` : 
                   debugInfo.indexStatus === "empty" ? '⚠️ Empty' : 
                   debugInfo.indexStatus === "error" ? '❌ Error' : '❓ Unknown'}
          </div>
        </div>
      )}
    </div>
  );
}
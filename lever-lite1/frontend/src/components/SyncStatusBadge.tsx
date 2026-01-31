import React from "react";

interface SyncStatusBadgeProps {
  syncStatus: {
    syncStatus?: {
      mappingAppSync?: { synced: boolean };
      jiraSync?: { synced: boolean };
    };
    confirmedStartDate?: string;
  } | null;
  isLoading?: boolean;
}

export const SyncStatusBadge: React.FC<SyncStatusBadgeProps> = ({
  syncStatus,
  isLoading = false,
}) => {
  if (isLoading) {
    return (
      <div className="flex items-center gap-1">
        <div className="w-3 h-3 bg-yellow-500 rounded-full animate-pulse"></div>
        <span className="text-xs font-medium text-yellow-700">Syncing...</span>
      </div>
    );
  }

  if (!syncStatus) {
    return null;
  }

  const isSynced =
    syncStatus.syncStatus?.mappingAppSync?.synced &&
    syncStatus.syncStatus?.jiraSync?.synced;

  if (isSynced) {
    return (
      <div className="flex items-center gap-1">
        <div className="w-3 h-3 bg-green-500 rounded-full"></div>
        <span className="text-xs font-medium text-green-700">Synced</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <div className="w-3 h-3 bg-yellow-500 rounded-full animate-pulse"></div>
      <span className="text-xs font-medium text-yellow-700">Syncing...</span>
    </div>
  );
};

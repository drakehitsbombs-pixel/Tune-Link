import { RefreshCw, Database, AlertCircle, CheckCircle2, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useIndexMetadata, useSyncSquiglink, useHeadphoneModelCount } from "@/hooks/useHeadphoneModels";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";

export function IndexSyncPanel() {
  const { data: metadata, isLoading: metadataLoading } = useIndexMetadata();
  const { data: modelCount } = useHeadphoneModelCount();
  const syncMutation = useSyncSquiglink();

  const handleSync = async () => {
    try {
      toast.info("Starting Squiglink sync...");
      const result = await syncMutation.mutateAsync();
      toast.success(result.message || "Sync completed successfully");
    } catch (error: any) {
      toast.error(`Sync failed: ${error.message}`);
    }
  };

  const isSyncing = metadata?.sync_status === "syncing" || syncMutation.isPending;

  return (
    <Card className="glass-card">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5 text-primary" />
              Squiglink Index
            </CardTitle>
            <CardDescription>
              Headphone frequency response database from squig.link
            </CardDescription>
          </div>
          <StatusBadge status={metadata?.sync_status || "idle"} />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-4">
          <div className="p-3 rounded-lg bg-secondary/50">
            <p className="text-xs text-muted-foreground">Models in Database</p>
            <p className="text-2xl font-display font-bold">
              {modelCount?.toLocaleString() || "—"}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-secondary/50">
            <p className="text-xs text-muted-foreground">Last Synced</p>
            <p className="text-sm font-medium">
              {metadata?.last_synced_at ? (
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {formatDistanceToNow(new Date(metadata.last_synced_at), { addSuffix: true })}
                </span>
              ) : (
                "Never"
              )}
            </p>
          </div>
        </div>

        {/* Error display */}
        {metadata?.sync_error && (
          <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 flex items-start gap-2">
            <AlertCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium text-destructive">Sync Error</p>
              <p className="text-muted-foreground">{metadata.sync_error}</p>
            </div>
          </div>
        )}

        {/* Sync button */}
        <Button
          onClick={handleSync}
          disabled={isSyncing}
          className="w-full"
          variant={isSyncing ? "secondary" : "default"}
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${isSyncing ? "animate-spin" : ""}`} />
          {isSyncing ? "Syncing..." : "Refresh Index"}
        </Button>

        {metadataLoading && (
          <p className="text-xs text-center text-muted-foreground">Loading metadata...</p>
        )}
      </CardContent>
    </Card>
  );
}

function StatusBadge({ status }: { status: string }) {
  switch (status) {
    case "syncing":
      return (
        <Badge variant="secondary" className="animate-pulse">
          <RefreshCw className="h-3 w-3 mr-1 animate-spin" />
          Syncing
        </Badge>
      );
    case "error":
      return (
        <Badge variant="destructive">
          <AlertCircle className="h-3 w-3 mr-1" />
          Error
        </Badge>
      );
    default:
      return (
        <Badge variant="outline" className="text-success border-success/30">
          <CheckCircle2 className="h-3 w-3 mr-1" />
          Ready
        </Badge>
      );
  }
}

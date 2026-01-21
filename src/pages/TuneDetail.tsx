import { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { 
  ArrowLeft, 
  Headphones, 
  Share2, 
  Check, 
  Copy, 
  Settings, 
  GitFork,
  Globe,
  Link2,
  Lock,
  User,
  Loader2,
  Trash2,
  Compass
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useTune, useDeleteTune, getGoalLabel } from "@/hooks/useTunes";
import { useAuthContext } from "@/contexts/AuthContext";
import { TuneFiltersDisplay } from "@/components/tune/TuneFiltersDisplay";
import { TuneExportDropdown } from "@/components/tune/TuneExportDropdown";
import { EditTuneModal } from "@/components/tune/EditTuneModal";
import { VisibilityControls } from "@/components/tune/VisibilityControls";
import { TuneActions } from "@/components/tune/TuneActions";
import { ForkAttribution } from "@/components/tune/ForkAttribution";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import modelsData from "@/data/models.json";
import targetsData from "@/data/targets.json";
import { HeadphoneModel, TargetsData } from "@/types/audio";

const models = modelsData as HeadphoneModel[];
const targets = targetsData as TargetsData;

export default function TuneDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { profile } = useAuthContext();
  const { data: tune, isLoading, error } = useTune(id);
  const deleteTune = useDeleteTune();

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  const isOwner = profile && tune && profile.id === tune.owner_id;

  const handleShare = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      toast.success("Link copied to clipboard!");
      setTimeout(() => setShareCopied(false), 2000);
    } catch {
      toast.error("Failed to copy link");
    }
  };

  const handleCopyFilters = async () => {
    if (!tune) return;
    const text = tune.filters
      .map((f, i) => `${i + 1}. ${f.type} @ ${f.freq}Hz, ${f.gain > 0 ? "+" : ""}${f.gain}dB, Q=${f.q}`)
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Filters copied to clipboard!");
    } catch {
      toast.error("Failed to copy");
    }
  };

  const handleDelete = async () => {
    if (!tune) return;
    try {
      await deleteTune.mutateAsync(tune.id);
      toast.success("Tune deleted");
      navigate("/library");
    } catch {
      toast.error("Failed to delete tune");
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error || !tune) {
    return (
      <div className="container max-w-2xl py-16 text-center">
        <h1 className="text-2xl font-bold mb-4">Tune not found</h1>
        <p className="text-muted-foreground mb-6">
          This tune may be private or doesn't exist.
        </p>
        <Button asChild>
          <Link to="/">Go Home</Link>
        </Button>
      </div>
    );
  }

  const model = models.find((m) => m.id === tune.model_id);
  const modelName = model
    ? `${model.brand} ${model.name}`
    : tune.custom_model_name || "Unknown Model";
  const targetName = tune.target_id && targets[tune.target_id]
    ? targets[tune.target_id].name
    : null;

  const visibilityLabels = {
    private: { icon: <Lock className="w-3 h-3" />, label: "Private" },
    unlisted: { icon: <Link2 className="w-3 h-3" />, label: "Unlisted" },
    public: { icon: <Globe className="w-3 h-3" />, label: "Public" },
  };

  return (
    <div className="container max-w-4xl py-6 space-y-6">
      {/* Back button */}
      <Button variant="ghost" size="sm" asChild>
        <Link to="/" className="gap-2">
          <ArrowLeft className="w-4 h-4" />
          Back
        </Link>
      </Button>

      {/* Header */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold">{tune.title}</h1>
              <Badge variant="outline" className="gap-1">
                {visibilityLabels[tune.visibility].icon}
                {visibilityLabels[tune.visibility].label}
              </Badge>
            </div>
            
            {tune.description && (
              <p className="text-muted-foreground">{tune.description}</p>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
            {/* Visibility controls for owner */}
            {isOwner && <VisibilityControls tune={tune} />}

            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={handleShare}>
                {shareCopied ? (
                  <Check className="w-4 h-4 mr-2 text-green-500" />
                ) : (
                  <Share2 className="w-4 h-4 mr-2" />
                )}
                Share
              </Button>
              
              {isOwner && (
                <Button variant="outline" size="sm" onClick={() => setEditModalOpen(true)}>
                  <Settings className="w-4 h-4 mr-2" />
                  Edit
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Public indicator with link to Explore */}
        {tune.visibility === "public" && (
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-xs text-green-600 hover:text-green-700 transition-colors"
          >
            <Compass className="w-3 h-3" />
            Listed on Explore
          </Link>
        )}

        {/* Creator info */}
        {tune.owner && (
          <Link
            to={`/u/${tune.owner.username}`}
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <Avatar className="w-5 h-5">
              <AvatarImage src={tune.owner.avatar_url || undefined} />
              <AvatarFallback className="text-xs">
                {tune.owner.username[0].toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <span>{tune.owner.display_name || tune.owner.username}</span>
            <span className="text-muted-foreground/50">•</span>
            <span className="text-muted-foreground/70">
              {formatDistanceToNow(new Date(tune.created_at), { addSuffix: true })}
            </span>
          </Link>
        )}

        {/* Fork attribution */}
        {tune.forked_from_tune_id && (
          <ForkAttribution forkedFromTuneId={tune.forked_from_tune_id} />
        )}

        {/* Social actions */}
        <div className="flex items-center gap-4">
          <TuneActions tune={tune} showCounts />
        </div>
      </div>

      <Separator />

      {/* Model and settings */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Headphone Model
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Headphones className="w-5 h-5 text-primary" />
              <span className="font-medium">{modelName}</span>
            </div>
            {model && (
              <Button variant="link" size="sm" className="px-0 mt-1" asChild>
                <Link to={`/model/${model.id}`}>View model →</Link>
              </Button>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary">{tune.mode === "pro" ? "Pro Mode" : "Simple Mode"}</Badge>
              <Badge variant="outline">Smoothing: {tune.smoothing}</Badge>
              <Badge variant="outline">Channel: {tune.channel.toUpperCase()}</Badge>
            </div>
            {targetName && (
              <div className="text-sm text-muted-foreground">
                Target: {targetName}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Goal tags */}
      {tune.goal_tags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {tune.goal_tags.map((tag) => (
            <Badge key={tag} className="gap-1">
              {getGoalLabel(tag)}
            </Badge>
          ))}
        </div>
      )}

      {/* EQ Filters */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>EQ Filters ({tune.filters.length} bands)</CardTitle>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={handleCopyFilters}>
              <Copy className="w-4 h-4 mr-2" />
              Copy
            </Button>
            <TuneExportDropdown filters={tune.filters} tuneName={tune.title} />
          </div>
        </CardHeader>
        <CardContent>
          <TuneFiltersDisplay filters={tune.filters} />
        </CardContent>
      </Card>

      {/* Danger zone for owner */}
      {isOwner && (
        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle className="text-destructive">Danger Zone</CardTitle>
          </CardHeader>
          <CardContent>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm">
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete Tune
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete this tune?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action cannot be undone. The tune "{tune.title}" will be permanently deleted.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDelete}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardContent>
        </Card>
      )}

      {/* Edit modal */}
      {tune && (
        <EditTuneModal
          open={editModalOpen}
          onOpenChange={setEditModalOpen}
          tune={tune}
        />
      )}
    </div>
  );
}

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
  Loader2,
  Trash2,
  Download,
  Heart,
  Bookmark,
  Sliders
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
      toast.success("Link copied!");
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
      toast.success("Filters copied!");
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
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error || !tune) {
    return (
      <div className="container max-w-2xl py-20 text-center">
        <h1 className="text-2xl font-display font-bold mb-4">Tune not found</h1>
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

  const visibilityConfig = {
    private: { icon: <Lock className="w-3.5 h-3.5" />, label: "Private", color: "text-muted-foreground" },
    unlisted: { icon: <Link2 className="w-3.5 h-3.5" />, label: "Unlisted", color: "text-muted-foreground" },
    public: { icon: <Globe className="w-3.5 h-3.5" />, label: "Public", color: "text-green-500" },
  };

  return (
    <div className="container max-w-3xl py-6 space-y-8">
      {/* Back navigation */}
      <Button variant="ghost" size="sm" asChild className="gap-2 -ml-2">
        <Link to="/">
          <ArrowLeft className="w-4 h-4" />
          Back
        </Link>
      </Button>

      {/* Hero Section */}
      <div className="space-y-6">
        {/* Title and visibility */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl md:text-4xl font-display font-bold tracking-tight">
              {tune.title}
            </h1>
            <div className={`flex items-center gap-1 ${visibilityConfig[tune.visibility].color}`}>
              {visibilityConfig[tune.visibility].icon}
            </div>
          </div>

          {tune.description && (
            <p className="text-muted-foreground text-lg">{tune.description}</p>
          )}
        </div>

        {/* Model info - prominent */}
        <div className="flex items-center gap-3 py-4 px-5 bg-secondary/50 rounded-2xl">
          <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center">
            <Headphones className="w-6 h-6 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium truncate">{modelName}</p>
            <p className="text-sm text-muted-foreground">
              {targetName && `Target: ${targetName} • `}
              {tune.mode === "pro" ? "Pro Mode" : "Simple Mode"}
            </p>
          </div>
          {model && (
            <Button variant="ghost" size="sm" asChild className="text-primary">
              <Link to={`/model/${model.id}`}>View →</Link>
            </Button>
          )}
        </div>

        {/* Creator row */}
        {tune.owner && (
          <div className="flex items-center justify-between">
            <Link
              to={`/u/${tune.owner.username}`}
              className="flex items-center gap-3 hover:opacity-80 transition-opacity"
            >
              <Avatar className="w-10 h-10">
                <AvatarImage src={tune.owner.avatar_url || undefined} />
                <AvatarFallback className="text-sm bg-secondary">
                  {tune.owner.username[0].toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="font-medium text-sm">
                  {tune.owner.display_name || tune.owner.username}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(tune.created_at), { addSuffix: true })}
                </p>
              </div>
            </Link>

            {/* Fork attribution */}
            {tune.forked_from_tune_id && (
              <ForkAttribution forkedFromTuneId={tune.forked_from_tune_id} />
            )}
          </div>
        )}

        {/* Goal tags */}
        {tune.goal_tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {tune.goal_tags.map((tag) => (
              <Badge key={tag} variant="secondary" className="rounded-xl">
                {getGoalLabel(tag)}
              </Badge>
            ))}
          </div>
        )}
      </div>

      {/* Graph Preview Placeholder */}
      <div className="aspect-[16/9] bg-secondary/30 rounded-2xl flex items-center justify-center border border-border/50">
        <div className="text-center text-muted-foreground">
          <Sliders className="w-10 h-10 mx-auto mb-2 opacity-50" />
          <p className="text-sm">EQ Graph Preview</p>
          <p className="text-xs opacity-70">{tune.filters.length} bands</p>
        </div>
      </div>

      {/* Action Buttons Row */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Social actions */}
        <TuneActions tune={tune} showCounts />

        <div className="flex-1" />

        {/* Export actions */}
        <Button variant="outline" size="sm" onClick={handleCopyFilters} className="rounded-xl gap-2">
          <Copy className="w-4 h-4" />
          Copy
        </Button>
        <TuneExportDropdown filters={tune.filters} tuneName={tune.title} />
        <Button variant="outline" size="sm" onClick={handleShare} className="rounded-xl gap-2">
          {shareCopied ? (
            <Check className="w-4 h-4 text-green-500" />
          ) : (
            <Share2 className="w-4 h-4" />
          )}
          Share
        </Button>
      </div>

      {/* EQ Filters Detail */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-semibold">EQ Filters</h2>
          <span className="text-sm text-muted-foreground">{tune.filters.length} bands</span>
        </div>
        <div className="bg-secondary/30 rounded-2xl p-4">
          <TuneFiltersDisplay filters={tune.filters} />
        </div>
      </div>

      {/* Settings info */}
      <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
        <Badge variant="outline" className="rounded-lg">Smoothing: {tune.smoothing}</Badge>
        <Badge variant="outline" className="rounded-lg">Channel: {tune.channel.toUpperCase()}</Badge>
      </div>

      {/* Owner controls */}
      {isOwner && (
        <div className="pt-6 border-t border-border/50 space-y-4">
          <div className="flex items-center gap-3">
            <VisibilityControls tune={tune} />
            <Button variant="outline" size="sm" onClick={() => setEditModalOpen(true)} className="rounded-xl gap-2">
              <Settings className="w-4 h-4" />
              Edit
            </Button>
          </div>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive hover:bg-destructive/10 rounded-xl gap-2">
                <Trash2 className="w-4 h-4" />
                Delete Tune
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this tune?</AlertDialogTitle>
                <AlertDialogDescription>
                  This action cannot be undone. "{tune.title}" will be permanently deleted.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleDelete}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-xl"
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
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

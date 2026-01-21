import { useState } from "react";
import { Globe, Link2, Lock, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useUpdateTune, Tune } from "@/hooks/useTunes";
import { toast } from "sonner";

interface VisibilityControlsProps {
  tune: Tune;
}

export function VisibilityControls({ tune }: VisibilityControlsProps) {
  const updateTune = useUpdateTune();
  const [isUpdating, setIsUpdating] = useState(false);

  const handleVisibilityChange = async (newVisibility: "private" | "unlisted" | "public") => {
    if (newVisibility === tune.visibility) return;

    setIsUpdating(true);
    try {
      await updateTune.mutateAsync({
        tuneId: tune.id,
        input: { visibility: newVisibility },
      });

      const messages = {
        public: "Published to Explore!",
        unlisted: "Tune is now unlisted",
        private: "Tune is now private",
      };
      toast.success(messages[newVisibility]);
    } catch (error) {
      toast.error("Failed to update visibility");
    } finally {
      setIsUpdating(false);
    }
  };

  if (tune.visibility === "public") {
    return (
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleVisibilityChange("unlisted")}
          disabled={isUpdating}
        >
          {isUpdating ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <Link2 className="w-4 h-4 mr-2" />
          )}
          Unpublish
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm">
              <Lock className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => handleVisibilityChange("private")}>
              <Lock className="w-4 h-4 mr-2" />
              Make Private
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  }

  if (tune.visibility === "unlisted") {
    return (
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          onClick={() => handleVisibilityChange("public")}
          disabled={isUpdating}
          className="bg-green-600 hover:bg-green-700"
        >
          {isUpdating ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <Globe className="w-4 h-4 mr-2" />
          )}
          Publish to Explore
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm">
              <Lock className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => handleVisibilityChange("private")}>
              <Lock className="w-4 h-4 mr-2" />
              Make Private
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  }

  // Private
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" disabled={isUpdating}>
          {isUpdating ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <Lock className="w-4 h-4 mr-2" />
          )}
          Change Visibility
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => handleVisibilityChange("public")}>
          <Globe className="w-4 h-4 mr-2" />
          Publish to Explore
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleVisibilityChange("unlisted")}>
          <Link2 className="w-4 h-4 mr-2" />
          Make Unlisted
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

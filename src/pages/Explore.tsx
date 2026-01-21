import { useState } from "react";
import { Link } from "react-router-dom";
import { Search, Filter, SlidersHorizontal, Compass, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { TuneCard } from "@/components/tune/TuneCard";
import { useExploreTunes, ExploreTunesFilters, goalLabels } from "@/hooks/useTunes";
import { EQGoal } from "@/hooks/useEQGenerator";

const goalOptions: { id: EQGoal; label: string }[] = [
  { id: "bass", label: "Add warmth" },
  { id: "harsh", label: "Reduce harshness" },
  { id: "vocal", label: "Vocal clarity" },
  { id: "sibilance", label: "Tame sibilance" },
  { id: "target", label: "Match target" },
];

export default function Explore() {
  const [search, setSearch] = useState("");
  const [selectedGoals, setSelectedGoals] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<"newest" | "oldest">("newest");

  const filters: ExploreTunesFilters = {
    search: search || undefined,
    goalTags: selectedGoals.length > 0 ? selectedGoals : undefined,
    sortBy,
  };

  const { data: tunes, isLoading, error } = useExploreTunes(filters);

  const toggleGoal = (goalId: string) => {
    setSelectedGoals((prev) =>
      prev.includes(goalId)
        ? prev.filter((g) => g !== goalId)
        : [...prev, goalId]
    );
  };

  const clearFilters = () => {
    setSearch("");
    setSelectedGoals([]);
    setSortBy("newest");
  };

  const hasActiveFilters = search || selectedGoals.length > 0 || sortBy !== "newest";

  return (
    <div className="container py-6 space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-display font-bold flex items-center gap-3">
          <Compass className="w-8 h-8 text-primary" />
          Explore
        </h1>
        <p className="text-muted-foreground">
          Discover EQ tunes shared by the community
        </p>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by model name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>

        <div className="flex gap-2">
          {/* Sort */}
          <Select value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest</SelectItem>
              <SelectItem value="oldest">Oldest</SelectItem>
            </SelectContent>
          </Select>

          {/* Mobile filter sheet */}
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" className="sm:hidden">
                <Filter className="w-4 h-4" />
                {selectedGoals.length > 0 && (
                  <Badge variant="secondary" className="ml-1 h-5 w-5 p-0 justify-center">
                    {selectedGoals.length}
                  </Badge>
                )}
              </Button>
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader>
                <SheetTitle>Filters</SheetTitle>
              </SheetHeader>
              <div className="mt-6 space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Goal</label>
                  <div className="flex flex-wrap gap-2">
                    {goalOptions.map((goal) => (
                      <Badge
                        key={goal.id}
                        variant={selectedGoals.includes(goal.id) ? "default" : "outline"}
                        className="cursor-pointer"
                        onClick={() => toggleGoal(goal.id)}
                      >
                        {goal.label}
                      </Badge>
                    ))}
                  </div>
                </div>
                {hasActiveFilters && (
                  <Button variant="ghost" size="sm" onClick={clearFilters}>
                    Clear all filters
                  </Button>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {/* Desktop goal filters */}
      <div className="hidden sm:flex items-center gap-2 flex-wrap">
        <span className="text-sm text-muted-foreground mr-1">Filter by goal:</span>
        {goalOptions.map((goal) => (
          <Badge
            key={goal.id}
            variant={selectedGoals.includes(goal.id) ? "default" : "outline"}
            className="cursor-pointer transition-all hover:scale-105"
            onClick={() => toggleGoal(goal.id)}
          >
            {goal.label}
          </Badge>
        ))}
        {hasActiveFilters && (
          <Button variant="ghost" size="sm" className="ml-2" onClick={clearFilters}>
            Clear filters
          </Button>
        )}
      </div>

      {/* Results */}
      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      ) : error ? (
        <div className="text-center py-16">
          <p className="text-destructive">Failed to load tunes</p>
        </div>
      ) : tunes && tunes.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {tunes.map((tune) => (
            <TuneCard key={tune.id} tune={tune} />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 space-y-4">
          <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mx-auto">
            <Compass className="w-8 h-8 text-muted-foreground" />
          </div>
          <div>
            <h3 className="font-semibold mb-1">No tunes found</h3>
            <p className="text-sm text-muted-foreground">
              {hasActiveFilters
                ? "Try adjusting your filters"
                : "Be the first to publish a tune!"}
            </p>
          </div>
          {hasActiveFilters && (
            <Button variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

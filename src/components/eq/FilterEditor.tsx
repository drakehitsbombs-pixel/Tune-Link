import { useState, useCallback } from "react";
import { Plus, Trash2, GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EQFilter, FilterType, formatFilterType, formatFrequency } from "@/hooks/useEQGenerator";

interface FilterEditorProps {
  filters: EQFilter[];
  onFiltersChange: (filters: EQFilter[]) => void;
  maxBands?: number;
}

const FILTER_TYPES: { value: FilterType | "notch"; label: string }[] = [
  { value: "peaking", label: "Peak" },
  { value: "lowShelf", label: "Low Shelf" },
  { value: "highShelf", label: "High Shelf" },
  { value: "notch", label: "Notch" },
];

export function FilterEditor({
  filters,
  onFiltersChange,
  maxBands = 20,
}: FilterEditorProps) {
  const [selectedFilterId, setSelectedFilterId] = useState<number | null>(null);

  const selectedFilter = filters.find(f => f.id === selectedFilterId);

  const handleAddFilter = useCallback(() => {
    if (filters.length >= maxBands) return;
    
    const newId = Math.max(0, ...filters.map(f => f.id)) + 1;
    const newFilter: EQFilter = {
      id: newId,
      type: "peaking",
      freq: 1000,
      gain: 0,
      q: 1.4,
    };
    
    onFiltersChange([...filters, newFilter]);
    setSelectedFilterId(newId);
  }, [filters, maxBands, onFiltersChange]);

  const handleRemoveFilter = useCallback((id: number) => {
    onFiltersChange(filters.filter(f => f.id !== id));
    if (selectedFilterId === id) {
      setSelectedFilterId(null);
    }
  }, [filters, selectedFilterId, onFiltersChange]);

  const handleUpdateFilter = useCallback((id: number, updates: Partial<EQFilter>) => {
    onFiltersChange(filters.map(f => 
      f.id === id ? { ...f, ...updates } : f
    ));
  }, [filters, onFiltersChange]);

  const handleFrequencyChange = (value: string) => {
    if (!selectedFilter) return;
    const freq = parseFloat(value);
    if (!isNaN(freq) && freq >= 20 && freq <= 20000) {
      handleUpdateFilter(selectedFilter.id, { freq });
    }
  };

  const handleGainChange = (value: number[]) => {
    if (!selectedFilter) return;
    handleUpdateFilter(selectedFilter.id, { gain: Math.round(value[0] * 10) / 10 });
  };

  const handleQChange = (value: number[]) => {
    if (!selectedFilter) return;
    handleUpdateFilter(selectedFilter.id, { q: Math.round(value[0] * 10) / 10 });
  };

  const handleTypeChange = (type: string) => {
    if (!selectedFilter) return;
    handleUpdateFilter(selectedFilter.id, { type: type as FilterType });
  };

  return (
    <div className="space-y-4">
      {/* Filter List */}
      <div className="rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead className="w-8 text-xs">#</TableHead>
              <TableHead className="text-xs">Type</TableHead>
              <TableHead className="text-xs">Freq</TableHead>
              <TableHead className="text-xs">Gain</TableHead>
              <TableHead className="text-xs">Q</TableHead>
              <TableHead className="w-8"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filters.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground text-xs py-4">
                  No filters. Click "Add Filter" to start.
                </TableCell>
              </TableRow>
            ) : (
              filters.map((filter) => (
                <TableRow 
                  key={filter.id}
                  className={`cursor-pointer transition-colors ${
                    selectedFilterId === filter.id ? "bg-primary/10" : "hover:bg-muted/30"
                  }`}
                  onClick={() => setSelectedFilterId(filter.id)}
                >
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {filter.id}
                  </TableCell>
                  <TableCell className="text-xs">
                    {formatFilterType(filter.type)}
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {formatFrequency(filter.freq)}
                  </TableCell>
                  <TableCell className={`font-mono text-xs ${
                    filter.gain > 0 ? "text-green-500" : filter.gain < 0 ? "text-red-400" : ""
                  }`}>
                    {filter.gain > 0 ? "+" : ""}{filter.gain}
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {filter.q}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 hover:bg-destructive/20 hover:text-destructive"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveFilter(filter.id);
                      }}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Add Filter Button */}
      <Button
        variant="outline"
        size="sm"
        onClick={handleAddFilter}
        disabled={filters.length >= maxBands}
        className="w-full"
      >
        <Plus className="h-3 w-3 mr-2" />
        Add Filter ({filters.length}/{maxBands})
      </Button>

      {/* Selected Filter Editor */}
      {selectedFilter && (
        <div className="space-y-4 p-3 rounded-lg bg-muted/20 border border-border animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-medium">Edit Filter #{selectedFilter.id}</Label>
          </div>

          {/* Type */}
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Type</Label>
            <Select value={selectedFilter.type} onValueChange={handleTypeChange}>
              <SelectTrigger className="h-8 text-xs bg-background">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-card border-border">
                {FILTER_TYPES.map(type => (
                  <SelectItem key={type.value} value={type.value} className="text-xs">
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Frequency */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs text-muted-foreground">Frequency</Label>
              <span className="text-xs font-mono text-primary">
                {formatFrequency(selectedFilter.freq)} Hz
              </span>
            </div>
            <Input
              type="number"
              value={selectedFilter.freq}
              onChange={(e) => handleFrequencyChange(e.target.value)}
              min={20}
              max={20000}
              className="h-8 text-xs font-mono"
            />
          </div>

          {/* Gain */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs text-muted-foreground">Gain</Label>
              <span className={`text-xs font-mono ${
                selectedFilter.gain > 0 ? "text-green-500" : 
                selectedFilter.gain < 0 ? "text-red-400" : ""
              }`}>
                {selectedFilter.gain > 0 ? "+" : ""}{selectedFilter.gain} dB
              </span>
            </div>
            <Slider
              value={[selectedFilter.gain]}
              onValueChange={handleGainChange}
              min={-15}
              max={15}
              step={0.1}
              className="py-2"
            />
          </div>

          {/* Q Factor */}
          {(selectedFilter.type === "peaking" || selectedFilter.type === "notch") && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs text-muted-foreground">Q (Width)</Label>
                <span className="text-xs font-mono">
                  {selectedFilter.q}
                </span>
              </div>
              <Slider
                value={[selectedFilter.q]}
                onValueChange={handleQChange}
                min={0.1}
                max={10}
                step={0.1}
                className="py-2"
              />
              <div className="flex justify-between text-[10px] text-muted-foreground">
                <span>Wide</span>
                <span>Narrow</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

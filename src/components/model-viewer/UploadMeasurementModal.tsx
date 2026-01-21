import { useState, useCallback, useRef, useMemo } from "react";
import { Upload, FileText, Check, AlertCircle, Download, Eye, Link2, Copy, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { parseFrequencyCSV, ParsedCSVResult, generateCSVTemplate, generateStereoCSVTemplate } from "@/lib/csvParser";
import { FrequencyGraph } from "./FrequencyGraph";
import { GraphDataPoint, CurveConfig } from "@/hooks/useFrequencyGraph";
import { HeadphoneModel, FrequencyPoint } from "@/types/audio";
import { toast } from "sonner";

interface UploadMeasurementModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUploadComplete: (model: HeadphoneModel, shareId: string) => void;
}

interface UploadedCurve {
  left: FrequencyPoint[];
  right: FrequencyPoint[];
}

export function UploadMeasurementModal({ open, onOpenChange, onUploadComplete }: UploadMeasurementModalProps) {
  const [step, setStep] = useState<"upload" | "preview" | "metadata" | "complete">("upload");
  const [csvContent, setCsvContent] = useState("");
  const [parseResult, setParseResult] = useState<ParsedCSVResult | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Metadata form
  const [metadata, setMetadata] = useState({
    brand: "",
    name: "",
    type: "Headphone" as "Headphone" | "IEM",
    rig: "",
    source: "",
    notes: ""
  });
  
  // Generated share info
  const [shareId, setShareId] = useState("");
  const [shareUrl, setShareUrl] = useState("");

  const resetState = () => {
    setStep("upload");
    setCsvContent("");
    setParseResult(null);
    setMetadata({ brand: "", name: "", type: "Headphone", rig: "", source: "", notes: "" });
    setShareId("");
    setShareUrl("");
  };

  const handleClose = () => {
    onOpenChange(false);
    setTimeout(resetState, 200);
  };

  const handleFile = useCallback((file: File) => {
    if (!file.name.endsWith(".csv") && !file.name.endsWith(".txt")) {
      toast.error("Please upload a CSV or TXT file");
      return;
    }
    
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      setCsvContent(content);
      const result = parseFrequencyCSV(content);
      setParseResult(result);
      
      if (result.success) {
        setStep("preview");
      }
    };
    reader.readAsText(file);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  }, [handleFile]);

  const handlePasteCSV = () => {
    if (!csvContent.trim()) {
      toast.error("Please paste some CSV content first");
      return;
    }
    
    const result = parseFrequencyCSV(csvContent);
    setParseResult(result);
    
    if (result.success) {
      setStep("preview");
    }
  };

  const handleSave = async () => {
    if (!metadata.brand.trim() || !metadata.name.trim()) {
      toast.error("Please enter the brand and model name");
      return;
    }

    if (!parseResult?.data) return;

    // Generate a unique ID for the uploaded measurement
    const id = `upload-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const model: HeadphoneModel = {
      id,
      brand: metadata.brand.trim(),
      name: metadata.name.trim(),
      type: metadata.type,
      tags: ["uploaded", metadata.type.toLowerCase()],
      curves: parseResult.data,
      metadata: {
        sourceName: metadata.source || "User Upload",
        rig: metadata.rig || "Unknown",
        date: new Date().toISOString().split("T")[0]
      }
    };

    // Store in localStorage for now (in production, this would go to a database)
    const existingUploads = JSON.parse(localStorage.getItem("uploadedMeasurements") || "[]");
    existingUploads.push(model);
    localStorage.setItem("uploadedMeasurements", JSON.stringify(existingUploads));

    // Generate share URL
    const shareData = btoa(JSON.stringify(model));
    const newShareId = id;
    const newShareUrl = `${window.location.origin}/model/${id}?data=${encodeURIComponent(shareData)}`;
    
    setShareId(newShareId);
    setShareUrl(newShareUrl);
    setStep("complete");
    
    toast.success("Measurement uploaded successfully!");
    onUploadComplete(model, newShareId);
  };

  const downloadTemplate = (stereo: boolean) => {
    const content = stereo ? generateStereoCSVTemplate() : generateCSVTemplate();
    const blob = new Blob([content], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = stereo ? "frequency_response_stereo.csv" : "frequency_response.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyShareUrl = () => {
    navigator.clipboard.writeText(shareUrl);
    toast.success("Share link copied!");
  };

  // Preview graph data and configs
  const previewGraphData = useMemo((): GraphDataPoint[] => {
    if (!parseResult?.data) return [];
    
    const { left, right } = parseResult.data;
    
    return left.map((point, i) => ({
      freq: point.freq,
      logFreq: Math.log10(point.freq),
      uploaded: parseResult.isStereo 
        ? (point.db + (right[i]?.db || point.db)) / 2 
        : point.db
    }));
  }, [parseResult]);

  const previewCurveConfigs = useMemo((): CurveConfig[] => [
    { id: "uploaded", name: "Uploaded", color: "hsl(var(--primary))", visible: true }
  ], []);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="w-5 h-5" />
            {step === "upload" && "Upload Measurement"}
            {step === "preview" && "Preview & Validate"}
            {step === "metadata" && "Add Details"}
            {step === "complete" && "Upload Complete"}
          </DialogTitle>
        </DialogHeader>

        {/* Step 1: Upload */}
        {step === "upload" && (
          <div className="space-y-4">
            {/* Drag & Drop Zone */}
            <div
              className={`relative border-2 border-dashed rounded-lg p-8 text-center transition-all ${
                dragActive 
                  ? "border-primary bg-primary/5" 
                  : "border-border hover:border-primary/50"
              }`}
              onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.txt"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
              />
              
              <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-sm font-medium mb-1">Drag & drop your CSV file</p>
              <p className="text-xs text-muted-foreground mb-4">
                or click to browse
              </p>
              <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
                Choose File
              </Button>
            </div>

            {/* Paste CSV */}
            <div className="space-y-2">
              <Label>Or paste CSV content:</Label>
              <Textarea
                placeholder={`freq,db\n20,-5\n100,0\n1000,0\n10000,2\n20000,-3`}
                value={csvContent}
                onChange={(e) => setCsvContent(e.target.value)}
                className="font-mono text-xs min-h-[120px]"
              />
              <Button onClick={handlePasteCSV} disabled={!csvContent.trim()}>
                Parse CSV
              </Button>
            </div>

            {/* Parse Error */}
            {parseResult && !parseResult.success && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 text-destructive">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <p className="text-sm">{parseResult.error}</p>
              </div>
            )}

            {/* Template Downloads */}
            <div className="flex items-center gap-2 pt-2">
              <span className="text-xs text-muted-foreground">Need a template?</span>
              <Button variant="ghost" size="sm" onClick={() => downloadTemplate(false)}>
                <Download className="w-3 h-3 mr-1" />
                Mono
              </Button>
              <Button variant="ghost" size="sm" onClick={() => downloadTemplate(true)}>
                <Download className="w-3 h-3 mr-1" />
                Stereo
              </Button>
            </div>
          </div>
        )}

        {/* Step 2: Preview */}
        {step === "preview" && parseResult?.data && (
          <div className="space-y-4">
            {/* Success Badge */}
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="bg-green-500/10 text-green-600">
                <Check className="w-3 h-3 mr-1" />
                Valid CSV
              </Badge>
              <span className="text-xs text-muted-foreground">
                {parseResult.rowCount} data points • {parseResult.isStereo ? "Stereo" : "Mono"}
              </span>
            </div>

            {/* Preview Graph */}
            <div className="h-[250px] bg-card/50 rounded-lg border border-border p-4">
              <FrequencyGraph
                data={previewGraphData}
                curveConfigs={previewCurveConfigs}
                yDomain={[-15, 15]}
              />
            </div>

            {/* Actions */}
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setStep("upload")}>
                Back
              </Button>
              <Button onClick={() => setStep("metadata")}>
                <Eye className="w-4 h-4 mr-2" />
                Looks Good
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Metadata */}
        {step === "metadata" && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="brand">Brand *</Label>
                <Input
                  id="brand"
                  placeholder="e.g. Sennheiser"
                  value={metadata.brand}
                  onChange={(e) => setMetadata(prev => ({ ...prev, brand: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="name">Model Name *</Label>
                <Input
                  id="name"
                  placeholder="e.g. HD 600"
                  value={metadata.name}
                  onChange={(e) => setMetadata(prev => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Type</Label>
                <Select 
                  value={metadata.type} 
                  onValueChange={(v) => setMetadata(prev => ({ ...prev, type: v as "Headphone" | "IEM" }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Headphone">Headphone</SelectItem>
                    <SelectItem value="IEM">IEM</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="rig">Measurement Rig</Label>
                <Input
                  id="rig"
                  placeholder="e.g. GRAS 43AG, IEC-711"
                  value={metadata.rig}
                  onChange={(e) => setMetadata(prev => ({ ...prev, rig: e.target.value }))}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="source">Source</Label>
              <Input
                id="source"
                placeholder="e.g. Oratory1990, Crinacle, Self-measured"
                value={metadata.source}
                onChange={(e) => setMetadata(prev => ({ ...prev, source: e.target.value }))}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes (optional)</Label>
              <Textarea
                id="notes"
                placeholder="Any additional notes about this measurement..."
                value={metadata.notes}
                onChange={(e) => setMetadata(prev => ({ ...prev, notes: e.target.value }))}
              />
            </div>

            {/* Actions */}
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setStep("preview")}>
                Back
              </Button>
              <Button onClick={handleSave}>
                Save & Generate EQ
              </Button>
            </div>
          </div>
        )}

        {/* Step 4: Complete */}
        {step === "complete" && (
          <div className="space-y-4 text-center py-4">
            <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mx-auto">
              <Check className="w-8 h-8 text-green-600" />
            </div>
            <div>
              <h3 className="font-semibold mb-1">Measurement Saved!</h3>
              <p className="text-sm text-muted-foreground">
                Your measurement has been saved locally and you can generate EQ from it.
              </p>
            </div>

            {/* Share Link */}
            <div className="bg-muted/50 rounded-lg p-4 space-y-2">
              <Label className="flex items-center gap-1">
                <Link2 className="w-3 h-3" />
                Share Link
              </Label>
              <div className="flex gap-2">
                <Input 
                  value={shareUrl} 
                  readOnly 
                  className="font-mono text-xs"
                />
                <Button variant="outline" size="icon" onClick={copyShareUrl}>
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Share this link so others can view and use your measurement.
              </p>
            </div>

            <Button onClick={handleClose}>
              Open in EQ Assistant
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

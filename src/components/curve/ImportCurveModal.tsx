import { useState } from "react";
import { Upload, FileText, Check, AlertCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useImportCurve } from "@/hooks/useCurveFetcher";
import { parseCurveTxt, validateCurve } from "@/lib/curveFetcher";

interface ImportCurveModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  modelId: string;
  modelName: string;
  fileRefs: string[];
}

export function ImportCurveModal({
  open,
  onOpenChange,
  modelId,
  modelName,
  fileRefs,
}: ImportCurveModalProps) {
  const [selectedFileRef, setSelectedFileRef] = useState(fileRefs[0] || "");
  const [channel, setChannel] = useState<"L" | "R" | "avg">("avg");
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<{ valid: boolean; count: number; error?: string } | null>(null);

  const importMutation = useImportCurve();

  const handleTextChange = (value: string) => {
    setText(value);
    
    if (value.trim()) {
      const points = parseCurveTxt(value);
      const validation = validateCurve(points);
      setPreview({
        valid: validation.valid,
        count: points.length,
        error: validation.error,
      });
    } else {
      setPreview(null);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const content = await file.text();
    handleTextChange(content);
  };

  const handleImport = async () => {
    if (!preview?.valid) return;

    await importMutation.mutateAsync({
      modelId,
      fileRef: selectedFileRef,
      text,
      channel,
    });

    // Reset and close
    setText("");
    setPreview(null);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Import Frequency Response Data</DialogTitle>
          <DialogDescription>
            Import measurement data for {modelName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Variant selector */}
          {fileRefs.length > 1 && (
            <div className="space-y-2">
              <Label>Variant</Label>
              <Select value={selectedFileRef} onValueChange={setSelectedFileRef}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {fileRefs.map((ref) => (
                    <SelectItem key={ref} value={ref}>
                      {ref}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Channel selector */}
          <div className="space-y-2">
            <Label>Channel</Label>
            <Select value={channel} onValueChange={(v) => setChannel(v as typeof channel)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="L">Left (L)</SelectItem>
                <SelectItem value="R">Right (R)</SelectItem>
                <SelectItem value="avg">Average / Combined</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* File upload */}
          <div className="space-y-2">
            <Label>Upload File</Label>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" asChild className="relative">
                <label className="cursor-pointer">
                  <Upload className="h-4 w-4 mr-2" />
                  Choose .txt file
                  <input
                    type="file"
                    accept=".txt,.csv"
                    onChange={handleFileUpload}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                </label>
              </Button>
              <span className="text-xs text-muted-foreground">
                Or paste data below
              </span>
            </div>
          </div>

          {/* Text input */}
          <div className="space-y-2">
            <Label>Frequency Response Data</Label>
            <Textarea
              value={text}
              onChange={(e) => handleTextChange(e.target.value)}
              placeholder={`Paste frequency response data here...

Supported formats:
20    -5.2
100   0.0
1000  3.5
...

Or CSV: 20,-5.2`}
              className="h-40 font-mono text-xs"
            />
          </div>

          {/* Preview */}
          {preview && (
            <div
              className={`p-3 rounded-lg flex items-start gap-2 ${
                preview.valid
                  ? "bg-success/10 border border-success/30"
                  : "bg-destructive/10 border border-destructive/30"
              }`}
            >
              {preview.valid ? (
                <Check className="h-4 w-4 text-success shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
              )}
              <div className="text-sm">
                {preview.valid ? (
                  <p className="text-success">
                    Valid curve with {preview.count} data points
                  </p>
                ) : (
                  <p className="text-destructive">{preview.error}</p>
                )}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleImport}
              disabled={!preview?.valid || importMutation.isPending}
            >
              {importMutation.isPending ? (
                <>Importing...</>
              ) : (
                <>
                  <FileText className="h-4 w-4 mr-2" />
                  Import Curve
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

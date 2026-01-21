import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Download, FileText, Waves, BarChart3, Check, Copy } from "lucide-react";
import { EQFilter } from "@/hooks/useEQGenerator";
import {
  exportFilters,
  downloadAsFile,
  ExportFormat,
  getFormatName,
} from "@/lib/exportFormats";
import { toast } from "sonner";

interface TuneExportDropdownProps {
  filters: EQFilter[];
  tuneName?: string;
}

export function TuneExportDropdown({ filters, tuneName }: TuneExportDropdownProps) {
  const [copiedFormat, setCopiedFormat] = useState<ExportFormat | null>(null);

  const handleExport = (format: ExportFormat, action: "download" | "copy") => {
    const result = exportFilters(filters, format);

    if (action === "download") {
      const filename = tuneName
        ? `${tuneName.toLowerCase().replace(/\s+/g, "-")}-${result.filename}`
        : result.filename;
      downloadAsFile(result.formatted, filename, result.extension);
      toast.success(`Downloaded ${getFormatName(format)}`);
    } else {
      navigator.clipboard.writeText(result.formatted);
      setCopiedFormat(format);
      toast.success(`Copied ${getFormatName(format)} to clipboard`);
      setTimeout(() => setCopiedFormat(null), 2000);
    }
  };

  const formatIcons: Record<ExportFormat, React.ReactNode> = {
    eqapo: <FileText className="w-4 h-4" />,
    wavelet: <Waves className="w-4 h-4" />,
    graphic: <BarChart3 className="w-4 h-4" />,
  };

  const formats: ExportFormat[] = ["eqapo", "wavelet", "graphic"];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Download className="w-4 h-4" />
          Export
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {formats.map((format) => (
          <div key={format} className="flex">
            <DropdownMenuItem
              className="flex-1 gap-2"
              onClick={() => handleExport(format, "download")}
            >
              {formatIcons[format]}
              {getFormatName(format)}
            </DropdownMenuItem>
            <DropdownMenuItem
              className="px-2"
              onClick={() => handleExport(format, "copy")}
            >
              {copiedFormat === format ? (
                <Check className="w-4 h-4 text-green-500" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </DropdownMenuItem>
          </div>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

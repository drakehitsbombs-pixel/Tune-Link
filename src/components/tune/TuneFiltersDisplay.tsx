import { EQFilter, formatFilterType, formatFrequency } from "@/hooks/useEQGenerator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

interface TuneFiltersDisplayProps {
  filters: EQFilter[];
}

export function TuneFiltersDisplay({ filters }: TuneFiltersDisplayProps) {
  if (filters.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        No EQ filters configured
      </div>
    );
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[60px]">#</TableHead>
            <TableHead>Type</TableHead>
            <TableHead className="text-right">Frequency</TableHead>
            <TableHead className="text-right">Gain</TableHead>
            <TableHead className="text-right">Q</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filters.map((filter, index) => (
            <TableRow key={filter.id || index}>
              <TableCell className="font-mono text-muted-foreground">
                {index + 1}
              </TableCell>
              <TableCell>
                <Badge variant="outline" className="font-normal">
                  {formatFilterType(filter.type)}
                </Badge>
              </TableCell>
              <TableCell className="text-right font-mono">
                {formatFrequency(filter.freq)} Hz
              </TableCell>
              <TableCell className="text-right font-mono">
                <span className={filter.gain >= 0 ? "text-green-500" : "text-red-500"}>
                  {filter.gain > 0 ? "+" : ""}
                  {filter.gain} dB
                </span>
              </TableCell>
              <TableCell className="text-right font-mono">
                {filter.q.toFixed(2)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

import { cn } from "@/lib/utils";

type Status = 'received' | 'in_progress' | 'delivered';

const statusConfig: Record<Status, { label: string; className: string }> = {
  received: {
    label: 'Received',
    className: 'bg-secondary text-muted-foreground',
  },
  in_progress: {
    label: 'In Progress',
    className: 'bg-primary/20 text-primary',
  },
  delivered: {
    label: 'Delivered',
    className: 'bg-success/20 text-success',
  },
};

export function StatusBadge({ status }: { status: Status }) {
  const config = statusConfig[status];
  
  return (
    <span className={cn(
      "inline-flex items-center px-3 py-1 rounded-full text-sm font-medium",
      config.className
    )}>
      {config.label}
    </span>
  );
}

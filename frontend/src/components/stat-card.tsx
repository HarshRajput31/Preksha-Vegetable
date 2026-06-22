import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

/** Dashboard metric tile: soft green icon chip + label + big value. */
export function StatCard({
  icon: Icon,
  label,
  value,
  trend,
  className,
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  trend?: string;
  className?: string;
}) {
  return (
    <Card className={cn('shadow-sm', className)}>
      <CardContent className="flex items-start gap-3 p-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-muted-foreground">{label}</p>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl font-bold leading-tight">{value}</p>
            {trend && <span className="text-xs font-medium text-primary">{trend}</span>}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

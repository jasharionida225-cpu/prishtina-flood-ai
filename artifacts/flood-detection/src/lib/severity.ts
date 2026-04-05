export type Severity = "low" | "medium" | "high" | "critical";
export type SensorStatus = "normal" | "warning" | "critical" | "offline";

export function severityColor(severity: Severity | string): string {
  switch (severity) {
    case "critical": return "text-red-500 dark:text-red-400";
    case "high": return "text-orange-500 dark:text-orange-400";
    case "medium": return "text-yellow-500 dark:text-yellow-400";
    case "low": return "text-green-500 dark:text-green-400";
    default: return "text-muted-foreground";
  }
}

export function severityBg(severity: Severity | string): string {
  switch (severity) {
    case "critical": return "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20";
    case "high": return "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20";
    case "medium": return "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/20";
    case "low": return "bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20";
    default: return "bg-muted text-muted-foreground";
  }
}

export function sensorStatusColor(status: SensorStatus | string): string {
  switch (status) {
    case "critical": return "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20";
    case "warning": return "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/20";
    case "normal": return "bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20";
    case "offline": return "bg-muted text-muted-foreground border-border";
    default: return "bg-muted text-muted-foreground";
  }
}

export function riskZoneColor(riskLevel: string): string {
  switch (riskLevel) {
    case "critical": return "#ef4444";
    case "high": return "#f97316";
    case "medium": return "#eab308";
    case "low": return "#22c55e";
    default: return "#94a3b8";
  }
}

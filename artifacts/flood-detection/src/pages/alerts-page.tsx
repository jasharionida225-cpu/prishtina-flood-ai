import { useListAlerts, useDismissAlert, getListAlertsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Bell, BellOff, MapPin, Clock, AlertTriangle, ShieldCheck } from "lucide-react";
import { severityBg, severityColor } from "@/lib/severity";
import { useLanguage } from "@/contexts/language-context";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

export default function AlertsPage() {
  const [filter, setFilter] = useState<"all" | "active">("active");
  const { data: alerts, isLoading } = useListAlerts(filter === "active" ? { active: true } : undefined);
  const dismissAlert = useDismissAlert();
  const queryClient = useQueryClient();
  const { t } = useLanguage();

  const handleDismiss = (id: number) => {
    dismissAlert.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAlertsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListAlertsQueryKey({ active: true }) });
      }
    });
  };

  const activeCount = alerts?.filter(a => a.isActive).length ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center shadow-md shadow-orange-500/20">
              <Bell className="h-5 w-5 text-white" />
            </div>
            {t.alerts.title}
          </h1>
          <p className="text-muted-foreground text-sm mt-2">
            {t.alerts.subtitle}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant={filter === "active" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter("active")}
            data-testid="button-filter-active"
          >
            {t.common.active}
          </Button>
          <Button
            variant={filter === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter("all")}
            data-testid="button-filter-all"
          >
            {t.common.all}
          </Button>
        </div>
      </div>

      {/* Active count summary */}
      {activeCount > 0 && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <div className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
          {activeCount} active alert{activeCount > 1 ? "s" : ""} in Prishtina
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[1,2,3,4].map(i => <Skeleton key={i} className="h-28 w-full" />)}
        </div>
      ) : alerts?.length === 0 ? (
        <Card className="border-green-500/20 bg-gradient-to-b from-green-500/5 to-card">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mb-4 ring-4 ring-green-500/10">
              <ShieldCheck className="h-8 w-8 text-green-500" />
            </div>
            <p className="text-lg font-semibold text-green-600 dark:text-green-400">{t.alerts.allClear}</p>
            <p className="text-muted-foreground text-sm mt-1">{t.alerts.allClearMsg}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {alerts?.map(alert => (
            <Card
              key={alert.id}
              className={`border transition-all ${!alert.isActive ? "opacity-60 border-border/40" : `border-l-4 shadow-sm ${alert.severity === "critical" ? "border-l-red-500" : alert.severity === "high" ? "border-l-orange-500" : alert.severity === "medium" ? "border-l-yellow-500" : "border-l-green-500"}`}`}
              data-testid={`card-alert-${alert.id}`}
            >
              <CardContent className="pt-4 pb-4">
                <div className="flex items-start gap-3">
                  <div className={`mt-0.5 shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${alert.isActive ? severityBg(alert.severity) : "bg-muted"}`}>
                    {alert.isActive ? (
                      <AlertTriangle className={`h-4 w-4 ${severityColor(alert.severity)}`} />
                    ) : (
                      <BellOff className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-semibold">{alert.title}</span>
                      <Badge variant="outline" className={`text-xs capitalize ${severityBg(alert.severity)}`}>
                        {alert.severity}
                      </Badge>
                      {!alert.isActive && (
                        <Badge variant="outline" className="text-xs text-muted-foreground">Dismissed</Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{alert.message}</p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                      {alert.street && (
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {alert.street}{alert.district ? `, ${alert.district}` : ""}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(alert.createdAt).toLocaleString("en-GB", {
                          day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit"
                        })}
                      </span>
                    </div>
                  </div>
                  {alert.isActive && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs shrink-0 hover:bg-muted"
                      onClick={() => handleDismiss(alert.id)}
                      disabled={dismissAlert.isPending}
                      data-testid={`button-dismiss-${alert.id}`}
                    >
                      Dismiss
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

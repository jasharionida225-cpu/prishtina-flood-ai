import { useGetDashboardSummary, useGetFloodHistory, useListAlerts, useListFloods } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { Droplets, Radio, Bell, FileText, ShieldAlert, CloudRain, Clock, TrendingUp } from "lucide-react";
import { severityBg, severityColor } from "@/lib/severity";
import { useLanguage } from "@/contexts/language-context";

export default function AuthorityDashboard() {
  const { data: summary, isLoading: summaryLoading } = useGetDashboardSummary();
  const { data: history, isLoading: historyLoading } = useGetFloodHistory({ days: 14 });
  const { data: activeAlerts } = useListAlerts({ active: true });
  const { data: recentFloods } = useListFloods({ status: "active", limit: 5 });
  const { t } = useLanguage();

  const kpis = [
    {
      title: t.authority.activeFloods,
      value: summary?.activeFloodCount ?? 0,
      icon: Droplets,
      color: "text-blue-500",
      bg: "bg-blue-500/10",
    },
    {
      title: t.authority.criticalSensors,
      value: summary?.criticalSensors ?? 0,
      sub: `${t.authority.ofTotal} ${summary?.totalSensors ?? 0} ${t.authority.total}`,
      icon: Radio,
      color: "text-red-500",
      bg: "bg-red-500/10",
    },
    {
      title: t.authority.activeAlerts,
      value: summary?.activeAlerts ?? 0,
      icon: Bell,
      color: "text-orange-500",
      bg: "bg-orange-500/10",
    },
    {
      title: t.authority.pendingReports,
      value: summary?.pendingReports ?? 0,
      icon: FileText,
      color: "text-yellow-500",
      bg: "bg-yellow-500/10",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ShieldAlert className="h-6 w-6 text-primary" />
            {t.authority.commandCenter}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">{t.authority.commandSubtitle}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className={`flex items-center gap-2 rounded-lg border px-3 py-2 ${severityBg(summary?.overallRiskLevel ?? "low")}`} data-testid="badge-overall-risk">
            <span className="text-xs font-medium">{t.authority.overallRiskLabel}</span>
            <span className={`text-sm font-bold capitalize ${severityColor(summary?.overallRiskLevel ?? "low")}`}>
              {summary?.overallRiskLevel ?? t.common.low}
            </span>
          </div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <CloudRain className="h-3 w-3" />
            {summary?.currentRainfallMmPerHr?.toFixed(1) ?? "0"} mm/hr
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <Card key={kpi.title} data-testid={`card-kpi-${kpi.title.toLowerCase().replace(/\s+/g, "-")}`}>
            <CardContent className="pt-4">
              <div className="flex items-start justify-between">
                <div>
                  {summaryLoading ? (
                    <Skeleton className="h-8 w-12 mb-1" />
                  ) : (
                    <p className="text-3xl font-bold">{kpi.value}</p>
                  )}
                  <p className="text-xs text-muted-foreground mt-0.5">{kpi.title}</p>
                  {kpi.sub && <p className="text-xs text-muted-foreground">{kpi.sub}</p>}
                </div>
                <div className={`rounded-lg p-2 ${kpi.bg}`}>
                  <kpi.icon className={`h-5 w-5 ${kpi.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Flood History Chart */}
        <Card className="lg:col-span-3" data-testid="card-flood-history-chart">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              {t.authority.floodHistoryChart}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {historyLoading ? (
              <Skeleton className="h-48 w-full" />
            ) : !history || history.length === 0 ? (
              <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
                {t.authority.noHistoricalData}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={history} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                    tickFormatter={(v) => new Date(v).toLocaleDateString("sq-AL", { month: "short", day: "numeric" })}
                  />
                  <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                  <Tooltip
                    contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "0.5rem" }}
                    labelFormatter={(v) => new Date(v).toLocaleDateString("sq-AL", { weekday: "short", month: "short", day: "numeric" })}
                  />
                  <Bar dataKey="floodCount" name={t.authority.activeFloodEvents} fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Recent Floods */}
        <Card className="lg:col-span-2" data-testid="card-recent-floods">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Droplets className="h-4 w-4 text-primary" />
              {t.authority.activeFloodEvents}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentFloods?.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">{t.authority.noActiveFloods}</p>
            ) : (
              <div className="space-y-2">
                {recentFloods?.map(flood => (
                  <div key={flood.id} className="flex items-start gap-2 py-2 border-b last:border-0" data-testid={`row-flood-${flood.id}`}>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium">{flood.street}</span>
                        <Badge variant="outline" className={`text-xs capitalize ${severityBg(flood.severity)}`}>{flood.severity}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{flood.district} · {flood.waterLevelCm}cm</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Active Alerts */}
      {activeAlerts && activeAlerts.length > 0 && (
        <Card data-testid="card-active-alerts">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Bell className="h-4 w-4 text-orange-500" />
              {t.authority.activeAlerts} ({activeAlerts.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {activeAlerts.slice(0, 4).map(alert => (
                <div key={alert.id} className={`rounded-md border px-3 py-2 flex items-start gap-2 ${severityBg(alert.severity)}`} data-testid={`alert-row-${alert.id}`}>
                  <div className="flex-1">
                    <p className="text-sm font-medium">{alert.title}</p>
                    <p className="text-xs opacity-80">{alert.message}</p>
                  </div>
                  <span className="flex items-center gap-1 text-xs opacity-60 shrink-0">
                    <Clock className="h-3 w-3" />
                    {new Date(alert.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

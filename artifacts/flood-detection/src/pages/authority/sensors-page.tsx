import { useListSensors, useGetSensorStats, useUpdateSensor, getListSensorsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Radio, Activity, AlertTriangle, WifiOff, CheckCircle2 } from "lucide-react";
import { sensorStatusColor } from "@/lib/severity";
import { useLanguage } from "@/contexts/language-context";
import { useQueryClient } from "@tanstack/react-query";

export default function SensorsPage() {
  const { data: sensors, isLoading } = useListSensors();
  const { data: stats } = useGetSensorStats();
  const updateSensor = useUpdateSensor();
  const queryClient = useQueryClient();
  const { t } = useLanguage();

  const simulateReading = (id: number) => {
    const waterLevel = Math.random() * 30;
    const blockage = Math.random() * 100;
    const status = waterLevel > 25 ? "critical" : waterLevel > 15 ? "warning" : "normal";
    updateSensor.mutate({ id, data: { waterLevelCm: parseFloat(waterLevel.toFixed(1)), blockagePercent: parseFloat(blockage.toFixed(1)), status } }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListSensorsQueryKey() }),
    });
  };

  const statCards = [
    { label: t.common.normal,   count: stats?.normalCount ?? 0,   icon: CheckCircle2, color: "text-green-500",         bg: "bg-green-500/10" },
    { label: t.common.warning,  count: stats?.warningCount ?? 0,  icon: AlertTriangle, color: "text-yellow-500",       bg: "bg-yellow-500/10" },
    { label: t.common.critical, count: stats?.criticalCount ?? 0, icon: Activity,      color: "text-red-500",          bg: "bg-red-500/10" },
    { label: t.common.offline,  count: stats?.offlineCount ?? 0,  icon: WifiOff,       color: "text-muted-foreground", bg: "bg-muted" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Radio className="h-6 w-6 text-primary" />
          {t.sensors.title}
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          {stats?.totalSensors ?? 0} {t.sensors.monitoringSubtitle}
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(s => (
          <Card key={s.label} data-testid={`card-sensor-stat-${s.label.toLowerCase()}`}>
            <CardContent className="pt-4 flex items-center gap-3">
              <div className={`rounded-lg p-2 ${s.bg}`}>
                <s.icon className={`h-5 w-5 ${s.color}`} />
              </div>
              <div>
                <p className="text-2xl font-bold">{s.count}</p>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card data-testid="card-sensors-table">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{t.sensors.allSensors}</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              {[1,2,3,4,5].map(i => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : sensors?.length === 0 ? (
            <p className="text-muted-foreground text-sm py-4 text-center">{t.sensors.noneConfigured}</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t.sensors.colName}</TableHead>
                    <TableHead>{t.sensors.colLocation}</TableHead>
                    <TableHead>{t.sensors.colType}</TableHead>
                    <TableHead>{t.sensors.colStatus}</TableHead>
                    <TableHead>{t.sensors.colWaterLevel}</TableHead>
                    <TableHead>{t.sensors.colBlockage}</TableHead>
                    <TableHead>{t.sensors.colLastReading}</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sensors?.map(sensor => (
                    <TableRow key={sensor.id} data-testid={`row-sensor-${sensor.id}`}>
                      <TableCell className="font-medium">{sensor.name}</TableCell>
                      <TableCell>
                        <div>
                          <p className="text-sm">{sensor.street}</p>
                          <p className="text-xs text-muted-foreground">{sensor.district}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-xs capitalize">{sensor.type.replace("_", " ")}</span>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`capitalize text-xs ${sensorStatusColor(sensor.status)}`}>
                          {sensor.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-16 rounded-full bg-muted overflow-hidden">
                            <div
                              className={`h-full rounded-full ${sensor.waterLevelCm > 25 ? "bg-red-500" : sensor.waterLevelCm > 15 ? "bg-yellow-500" : "bg-green-500"}`}
                              style={{ width: `${Math.min(100, (sensor.waterLevelCm / 30) * 100)}%` }}
                            />
                          </div>
                          <span className="text-sm font-mono">{sensor.waterLevelCm}cm</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className={`text-sm font-mono ${sensor.blockagePercent > 70 ? "text-red-500" : sensor.blockagePercent > 40 ? "text-yellow-500" : "text-muted-foreground"}`}>
                          {sensor.blockagePercent?.toFixed(0)}%
                        </span>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {new Date(sensor.lastReadingAt).toLocaleString("sq-AL", { month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit" })}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-xs"
                          onClick={() => simulateReading(sensor.id)}
                          disabled={updateSensor.isPending}
                          data-testid={`button-simulate-${sensor.id}`}
                        >
                          {t.sensors.simulate}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

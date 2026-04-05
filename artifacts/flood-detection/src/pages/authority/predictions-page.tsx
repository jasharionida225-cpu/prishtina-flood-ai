import { useGetCurrentPrediction, useGetRiskZones } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BrainCircuit, AlertTriangle, Clock, TrendingUp, MapPin, Shield } from "lucide-react";
import { severityBg, severityColor, riskZoneColor } from "@/lib/severity";
import { useLanguage } from "@/contexts/language-context";

function riskLevelLabel(level: string | undefined, t: ReturnType<typeof useLanguage>["t"]): string {
  const map: Record<string, string> = {
    critical: t.common.critical,
    high: t.common.high,
    medium: t.common.medium,
    low: t.common.low,
  };
  return map[level ?? "low"] ?? level ?? t.common.low;
}

export default function PredictionsPage() {
  const { data: prediction, isLoading: predLoading } = useGetCurrentPrediction();
  const { data: zones, isLoading: zonesLoading } = useGetRiskZones();
  const { t } = useLanguage();

  const sortedZones = zones?.slice().sort((a, b) => b.riskScore - a.riskScore);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <BrainCircuit className="h-6 w-6 text-primary" />
          {t.predictions.title}
        </h1>
        <p className="text-muted-foreground text-sm mt-1">{t.predictions.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main prediction card */}
        <div className="lg:col-span-2 space-y-4">
          <Card data-testid="card-prediction-main">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                {t.predictions.currentRisk}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {predLoading ? (
                <div className="space-y-4">
                  {[1,2,3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
                </div>
              ) : !prediction ? (
                <p className="text-muted-foreground text-sm">{t.predictions.noData}</p>
              ) : (
                <div className="space-y-6">
                  {/* Risk score gauge */}
                  <div className="flex items-center gap-6">
                    <div className="relative h-24 w-24 shrink-0">
                      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                        <circle cx="50" cy="50" r="40" fill="none" stroke="hsl(var(--muted))" strokeWidth="10" />
                        <circle
                          cx="50" cy="50" r="40"
                          fill="none"
                          stroke={riskZoneColor(prediction.riskLevel)}
                          strokeWidth="10"
                          strokeLinecap="round"
                          strokeDasharray={`${(prediction.overallRiskScore / 100) * 251.2} 251.2`}
                        />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center flex-col">
                        <span className="text-xl font-bold">{prediction.overallRiskScore?.toFixed(0)}</span>
                        <span className="text-xs text-muted-foreground">{t.predictions.score}</span>
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`text-3xl font-bold ${severityColor(prediction.riskLevel)}`} data-testid="text-risk-level">
                          {riskLevelLabel(prediction.riskLevel, t)}
                        </span>
                        <span className="text-muted-foreground">{t.predictions.riskLevel}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {t.predictions.confidence}: <span className="font-medium text-foreground">{prediction.confidencePercent?.toFixed(0)}%</span>
                      </p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                        <Clock className="h-3 w-3" />
                        {t.predictions.nextUpdate}: {prediction.nextUpdateAt ? new Date(prediction.nextUpdateAt).toLocaleString("sq-AL", {
                          hour: "2-digit", minute: "2-digit", day: "2-digit", month: "short"
                        }) : "—"}
                      </p>
                    </div>
                  </div>

                  {/* Trigger factors */}
                  {prediction.triggerFactors?.length > 0 && (
                    <div>
                      <p className="text-sm font-medium mb-2">{t.predictions.triggerFactors}</p>
                      <div className="flex flex-wrap gap-2">
                        {prediction.triggerFactors.map((f, i) => (
                          <Badge key={i} variant="outline" className="text-xs" data-testid={`badge-trigger-${i}`}>
                            <AlertTriangle className="h-3 w-3 mr-1 text-orange-500" />
                            {f}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Predicted flood areas */}
                  {prediction.predictedFloodAreas?.length > 0 && (
                    <div>
                      <p className="text-sm font-medium mb-2">{t.predictions.predictedAreas}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {prediction.predictedFloodAreas.map((area, i) => (
                          <div key={i} className={`rounded-md border px-3 py-2 flex items-center gap-2 text-sm ${severityBg("high")}`} data-testid={`card-area-${i}`}>
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-orange-500" />
                            <span>{area}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Risk Zones */}
        <Card data-testid="card-risk-zones-prediction">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Shield className="h-4 w-4" />
              {t.predictions.districtRiskZones}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {zonesLoading ? (
              <div className="space-y-2">{[1,2,3,4,5].map(i => <Skeleton key={i} className="h-14 w-full" />)}</div>
            ) : sortedZones?.length === 0 ? (
              <p className="text-muted-foreground text-sm">{t.predictions.noZoneData}</p>
            ) : (
              <div className="space-y-2">
                {sortedZones?.map(zone => (
                  <div key={zone.id} className={`rounded-md border p-3 ${severityBg(zone.riskLevel)}`} data-testid={`card-zone-${zone.id}`}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-sm">{zone.name}</span>
                      <Badge variant="outline" className={`text-xs ${severityBg(zone.riskLevel)}`}>
                        {riskLevelLabel(zone.riskLevel, t)}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 mb-1">
                      <div className="h-1.5 flex-1 rounded-full bg-background/50 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${zone.riskScore}%`, backgroundColor: riskZoneColor(zone.riskLevel) }}
                        />
                      </div>
                      <span className="text-xs font-mono">{zone.riskScore?.toFixed(0)}%</span>
                    </div>
                    {zone.affectedStreets?.length > 0 && (
                      <p className="text-xs opacity-70 truncate">
                        {zone.affectedStreets.slice(0, 2).join(", ")}
                        {zone.affectedStreets.length > 2 ? ` +${zone.affectedStreets.length - 2} ${t.predictions.more}` : ""}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

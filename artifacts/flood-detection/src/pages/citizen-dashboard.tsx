import { useState, useCallback } from "react";
import { useGetCurrentWeather, useListAlerts, useListFloods, useGetCurrentPrediction, useGetRiskZones, useListSensors } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertTriangle, Droplets, Thermometer, Wind, CloudRain, ShieldCheck, MapPin, Clock, ShieldAlert, X } from "lucide-react";
import { severityBg, severityColor } from "@/lib/severity";
import { useLanguage } from "@/contexts/language-context";
import { LiveWeatherWidget } from "@/components/live-weather-widget";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { LeafletMap } from "@/components/leaflet-map";
import { FloodGuidanceModal } from "@/components/flood-guidance-modal";

interface RiskZone {
  id: number;
  name: string;
  district: string;
  riskLevel: "low" | "medium" | "high" | "critical";
  riskScore: number;
  lat: number;
  lng: number;
  radius: number;
  affectedStreets: string[];
}

export default function CitizenDashboard() {
  const { data: weather, isLoading: weatherLoading } = useGetCurrentWeather();
  const { data: alerts } = useListAlerts({ active: true });
  const { data: floods, isLoading: floodsLoading } = useListFloods({ status: "active", limit: 5 });
  const { data: allFloods } = useListFloods({});
  const { data: prediction, isLoading: predLoading } = useGetCurrentPrediction();
  const { data: zones, isLoading: zonesLoading } = useGetRiskZones();
  const { data: sensors } = useListSensors();
  const { t } = useLanguage();

  const [dangerZone, setDangerZone] = useState<RiskZone | null>(null);
  const [dangerDismissed, setDangerDismissed] = useState(false);

  const handleDangerZoneDetected = useCallback((zone: RiskZone | null) => {
    setDangerZone(zone);
    setDangerDismissed(false);
  }, []);

  const activeAlerts = alerts?.filter(a => a.isActive) ?? [];
  const criticalAlerts = activeAlerts.filter(a => a.severity === "critical" || a.severity === "high");

  const mapRiskZones = (zones ?? []).map(z => ({
    ...z,
    affectedStreets: Array.isArray(z.affectedStreets) ? z.affectedStreets : [],
  }));

  const mapFloods = (allFloods ?? []).map(f => ({
    ...f,
    status: f.status as "active" | "resolved",
    severity: f.severity as "low" | "medium" | "high" | "critical",
  }));

  const mapSensors = (sensors ?? []).map(s => ({
    ...s,
    status: s.status as "normal" | "warning" | "critical" | "offline",
  }));

  const riskLevelLabel = (level?: string) => {
    const labels: Record<string, string> = {
      critical: t.common.critical,
      high: t.common.high,
      medium: t.common.medium,
      low: t.common.low,
    };
    return labels[level ?? "low"] ?? level ?? t.common.low;
  };

  const showDangerBanner = dangerZone && !dangerDismissed;

  return (
    <div className="space-y-6">
      {/* GPS Danger zone banner — shown when user is in a high-risk zone */}
      {showDangerBanner && (
        <div className="relative rounded-xl border border-red-500/50 bg-gradient-to-r from-red-500/15 to-orange-500/10 p-4">
          <div className="flex items-start gap-3">
            <div className="shrink-0 w-9 h-9 rounded-full bg-red-500/20 flex items-center justify-center animate-pulse">
              <ShieldAlert className="h-5 w-5 text-red-500" />
            </div>
            <div className="flex-1">
              <p className="font-bold text-red-500 text-sm">
                {t.map.dangerZoneAlert}
              </p>
              <p className="text-xs text-red-400/80 mt-1">
                {t.map.dangerZoneZone}: <strong>{dangerZone.name}</strong> — {t.map.dangerZoneMove}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <FloodGuidanceModal />
              <button onClick={() => setDangerDismissed(true)} className="text-red-400/60 hover:text-red-300">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Critical alerts banner */}
      {criticalAlerts.length > 0 && (
        <div className="rounded-xl border border-red-500/30 bg-gradient-to-r from-red-500/10 to-orange-500/5 p-4" data-testid="critical-alerts-banner">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 shrink-0 w-8 h-8 rounded-full bg-red-500/15 flex items-center justify-center">
              <AlertTriangle className="h-4 w-4 text-red-500" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-red-600 dark:text-red-400">{t.alerts.title}</p>
              <p className="text-sm text-red-600/80 dark:text-red-400/80 mt-0.5">
                {criticalAlerts[0]?.message}
              </p>
            </div>
            <Link href="/alerts">
              <Button variant="ghost" size="sm" className="text-xs text-red-500 hover:text-red-600 shrink-0">
                {t.nav.alerts}
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* ── HARTA INTERAKTIVE — e para gjë e dukshme ── */}
      <Card className="border-border/60 shadow-md overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <MapPin className="h-4 w-4 text-primary" />
            {t.map.title}
          </CardTitle>
          <div className="flex items-center gap-2">
            {prediction && (
              <Badge
                className={`text-xs capitalize ${prediction.riskLevel === "critical" ? "bg-red-500/20 text-red-600 border-red-500/30" : prediction.riskLevel === "high" ? "bg-orange-500/20 text-orange-600 border-orange-500/30" : prediction.riskLevel === "medium" ? "bg-yellow-500/20 text-yellow-700 border-yellow-500/30" : "bg-green-500/20 text-green-600 border-green-500/30"}`}
                variant="outline"
              >
                ⚠ {riskLevelLabel(prediction.riskLevel)}
              </Badge>
            )}
            <Link href="/map">
              <Button variant="ghost" size="sm" className="text-xs text-primary">
                {t.citizen.viewMap}
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-hidden">
          {zonesLoading ? (
            <Skeleton className="h-80 w-full rounded-none" />
          ) : (
            <LeafletMap
              riskZones={mapRiskZones}
              floods={mapFloods}
              sensors={mapSensors}
              height="360px"
              showSensors={true}
              showReports={false}
              showUserLocation={true}
              labels={{
                yourLocation: t.map.userLocation,
                inDanger: t.map.inDanger,
                safeLocation: t.map.safeLocation,
                activeFlood: t.map.popupActiveFlood,
                waterLevel: t.map.popupWaterLevel,
                riskScore: t.map.popupRiskScore,
                sensorStatus: t.map.popupSensorStatus,
                citizenReport: t.map.popupCitizenReport,
                reportedBy: t.map.popupReportedBy,
                critical: t.common.critical,
                high: t.common.high,
                medium: t.common.medium,
                low: t.common.low,
              }}
              onDangerZoneDetected={handleDangerZoneDetected}
            />
          )}
        </CardContent>
      </Card>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-border/60 shadow-sm hover:shadow-md transition-shadow" data-testid="card-risk-level">
          <CardContent className="pt-5 pb-4">
            <div className="flex items-start justify-between mb-3">
              <div className="w-9 h-9 rounded-xl bg-cyan-500/10 flex items-center justify-center">
                <ShieldCheck className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
              </div>
            </div>
            {predLoading ? <Skeleton className="h-8 w-24 mb-1" /> : (
              <>
                <span className={`text-2xl font-bold capitalize block ${severityColor(prediction?.riskLevel ?? "low")}`} data-testid="text-risk-level">
                  {riskLevelLabel(prediction?.riskLevel)}
                </span>
                <p className="text-xs text-muted-foreground mt-1">
                  {prediction?.confidencePercent?.toFixed(0) ?? 0}% {t.citizen.confidence}
                </p>
              </>
            )}
            <p className="text-xs font-medium text-muted-foreground mt-2">{t.citizen.overallRisk}</p>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-sm hover:shadow-md transition-shadow" data-testid="card-active-floods">
          <CardContent className="pt-5 pb-4">
            <div className="flex items-start justify-between mb-3">
              <div className="w-9 h-9 rounded-xl bg-blue-500/10 flex items-center justify-center">
                <Droplets className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
            {floodsLoading ? <Skeleton className="h-8 w-12 mb-1" /> : (
              <>
                <span className="text-2xl font-bold block" data-testid="text-active-floods">{floods?.length ?? 0}</span>
                <p className="text-xs text-muted-foreground mt-1">{t.citizen.locationsAffected}</p>
              </>
            )}
            <p className="text-xs font-medium text-muted-foreground mt-2">{t.citizen.activeFloods}</p>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-sm hover:shadow-md transition-shadow" data-testid="card-rainfall">
          <CardContent className="pt-5 pb-4">
            <div className="flex items-start justify-between mb-3">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/10 flex items-center justify-center">
                <CloudRain className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              </div>
            </div>
            {weatherLoading ? <Skeleton className="h-8 w-20 mb-1" /> : (
              <>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-bold" data-testid="text-rainfall">{weather?.rainfallMmPerHr?.toFixed(1) ?? "0"}</span>
                  <span className="text-sm text-muted-foreground">mm/hr</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">{weather?.condition ?? "N/A"}</p>
              </>
            )}
            <p className="text-xs font-medium text-muted-foreground mt-2">{t.citizen.rainfall}</p>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-sm hover:shadow-md transition-shadow" data-testid="card-temperature">
          <CardContent className="pt-5 pb-4">
            <div className="flex items-start justify-between mb-3">
              <div className="w-9 h-9 rounded-xl bg-orange-500/10 flex items-center justify-center">
                <Thermometer className="h-4 w-4 text-orange-600 dark:text-orange-400" />
              </div>
            </div>
            {weatherLoading ? <Skeleton className="h-8 w-20 mb-1" /> : (
              <>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-bold" data-testid="text-temperature">{weather?.tempC?.toFixed(1) ?? "N/A"}</span>
                  <span className="text-sm text-muted-foreground">°C</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                  <Wind className="h-3 w-3" />
                  {weather?.windSpeedKmh?.toFixed(0) ?? "0"} km/h {t.citizen.winds}
                </p>
              </>
            )}
            <p className="text-xs font-medium text-muted-foreground mt-2">{t.citizen.temperature}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Flood Events */}
        <Card className="shadow-sm border-border/60" data-testid="card-flood-events">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Droplets className="h-4 w-4 text-primary" />
              {t.citizen.activeFloodLocations}
            </CardTitle>
            <Link href="/map">
              <Button variant="ghost" size="sm" className="text-xs gap-1 text-primary">
                {t.citizen.viewMap}
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {floodsLoading ? (
              <div className="space-y-3">{[1, 2, 3].map(i => <Skeleton key={i} className="h-14 w-full" />)}</div>
            ) : floods?.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <div className="w-12 h-12 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-3">
                  <ShieldCheck className="h-6 w-6 text-green-500" />
                </div>
                <p className="font-medium text-green-600 dark:text-green-400">{t.citizen.noActiveFloods}</p>
              </div>
            ) : (
              <div className="space-y-2">
                {floods?.map(flood => (
                  <div key={flood.id} className={`flex items-start gap-3 rounded-lg border p-3 transition-colors ${severityBg(flood.severity)}`} data-testid={`card-flood-${flood.id}`}>
                    <div className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${flood.severity === "critical" ? "bg-red-500" : flood.severity === "high" ? "bg-orange-500" : "bg-yellow-500"}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-sm truncate">{flood.street}</span>
                        <Badge variant="outline" className={`text-xs capitalize ${severityBg(flood.severity)}`}>{flood.severity}</Badge>
                      </div>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-xs opacity-70 flex items-center gap-1">
                          <MapPin className="h-3 w-3" />{flood.district}
                        </span>
                        <span className="text-xs opacity-70">{flood.waterLevelCm}cm {t.citizen.waterLevel}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* AI Prediction */}
        <Card className="shadow-sm border-border/60" data-testid="card-prediction">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{t.citizen.aiPrediction}</CardTitle>
          </CardHeader>
          <CardContent>
            {predLoading ? (
              <div className="space-y-3">{[1, 2, 3].map(i => <Skeleton key={i} className="h-6 w-full" />)}</div>
            ) : !prediction ? (
              <p className="text-muted-foreground text-sm">{t.common.noData}</p>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">{t.citizen.riskScore}</span>
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-32 rounded-full bg-muted overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${prediction.riskLevel === "critical" ? "bg-red-500" : prediction.riskLevel === "high" ? "bg-orange-500" : prediction.riskLevel === "medium" ? "bg-yellow-500" : "bg-green-500"}`}
                        style={{ width: `${prediction.overallRiskScore}%` }}
                      />
                    </div>
                    <span className="text-sm font-bold">{prediction.overallRiskScore?.toFixed(0)}%</span>
                  </div>
                </div>

                {prediction.triggerFactors?.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2">{t.citizen.riskFactors}</p>
                    <div className="space-y-1">
                      {prediction.triggerFactors.slice(0, 3).map((f, i) => (
                        <div key={i} className="flex items-start gap-2 text-xs" data-testid={`badge-factor-${i}`}>
                          <AlertTriangle className="h-3 w-3 text-orange-500 mt-0.5 shrink-0" />
                          <span className="text-muted-foreground">{f}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {prediction.predictedFloodAreas?.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2">{t.citizen.highRiskAreas}</p>
                    <div className="flex flex-wrap gap-1">
                      {prediction.predictedFloodAreas.map((area, i) => (
                        <Badge key={i} variant="outline" className="text-xs border-orange-500/30 text-orange-600 bg-orange-500/10" data-testid={`text-area-${i}`}>
                          {area}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                <p className="text-xs text-muted-foreground flex items-center gap-1 pt-1 border-t border-border/40">
                  <Clock className="h-3 w-3" />
                  {t.citizen.updatesAt} {prediction.nextUpdateAt ? new Date(prediction.nextUpdateAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—"}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Risk Zones quick list */}
      {zones && zones.length > 0 && (
        <Card className="shadow-sm border-border/60" data-testid="card-risk-zones">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base">{t.map.riskZones}</CardTitle>
            <Link href="/map">
              <Button variant="ghost" size="sm" className="text-xs text-primary">{t.nav.riskMap}</Button>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {zones.map(zone => (
                <div key={zone.id} className={`rounded-lg border px-3 py-2.5 ${severityBg(zone.riskLevel)}`} data-testid={`card-zone-${zone.id}`}>
                  <p className="font-medium text-sm leading-tight">{zone.name}</p>
                  <p className="text-xs capitalize opacity-70 mt-0.5">{zone.riskLevel}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Live weather from Open-Meteo */}
      <LiveWeatherWidget />
    </div>
  );
}

import { useState, useCallback } from "react";
import { useGetRiskZones, useListFloods, useListSensors, useListReports } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { MapPin, Radio, AlertTriangle, Droplets, Siren, ShieldAlert, X } from "lucide-react";
import { severityBg } from "@/lib/severity";
import { useLanguage } from "@/contexts/language-context";
import { LeafletMap } from "@/components/leaflet-map";
import { FloodGuidanceModal } from "@/components/flood-guidance-modal";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/hooks/use-toast";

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

export default function MapPage() {
  const { data: zones, isLoading: zonesLoading } = useGetRiskZones();
  const { data: floods, isLoading: floodsLoading } = useListFloods({ status: "active" });
  const { data: allFloods } = useListFloods({});
  const { data: sensors } = useListSensors();
  const { data: reports } = useListReports({});
  const { t } = useLanguage();
  const { user } = useAuth();
  const { toast } = useToast();

  const isAuthority = user?.role === "authority";

  const [dangerZone, setDangerZone] = useState<RiskZone | null>(null);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [alertSending, setAlertSending] = useState(false);
  const [dangerDismissed, setDangerDismissed] = useState(false);

  const handleDangerZoneDetected = useCallback((zone: RiskZone | null) => {
    setDangerZone(zone);
    setDangerDismissed(false);
  }, []);

  const handleUserLocationUpdate = useCallback((lat: number, lng: number) => {
    setUserCoords({ lat, lng });
  }, []);

  const handleEmergencyAlert = async () => {
    if (!userCoords) {
      toast({
        title: t.map.emergencyNoLocation,
        description: t.map.emergencyNoLocationDesc,
        variant: "destructive",
      });
      return;
    }

    setAlertSending(true);
    try {
      const res = await fetch("/api/alerts/emergency", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          lat: userCoords.lat,
          lng: userCoords.lng,
          riskZoneName: dangerZone?.name,
          message: dangerZone
            ? `SOS — Qytetar në zonën "${dangerZone.name}" (rrezik ${dangerZone.riskLevel}). Koordinatat: ${userCoords.lat.toFixed(5)}, ${userCoords.lng.toFixed(5)}`
            : `SOS — Qytetar kërkon ndihmë. Koordinatat: ${userCoords.lat.toFixed(5)}, ${userCoords.lng.toFixed(5)}`,
        }),
      });

      if (res.ok) {
        toast({
          title: `✅ ${t.map.emergencySuccess}`,
          description: t.map.emergencySuccessDesc,
        });
      } else {
        throw new Error("Failed");
      }
    } catch {
      toast({
        title: t.map.emergencyError,
        description: t.map.emergencyErrorDesc,
        variant: "destructive",
      });
    } finally {
      setAlertSending(false);
    }
  };

  const riskLevelLabel = (level?: string) => {
    const labels: Record<string, string> = {
      critical: t.common.critical,
      high: t.common.high,
      medium: t.common.medium,
      low: t.common.low,
    };
    return labels[level ?? "low"] ?? level ?? t.common.low;
  };

  const legend = [
    { label: t.map.legendCritical, color: "#ef4444" },
    { label: t.map.legendHigh, color: "#f97316" },
    { label: t.map.legendMedium, color: "#eab308" },
    { label: t.map.legendLow, color: "#22c55e" },
  ];

  const sensorStats = [
    { label: t.map.total, count: sensors?.length ?? 0, color: "" },
    { label: t.common.critical, count: sensors?.filter(s => s.status === "critical").length ?? 0, color: "text-red-500" },
    { label: t.common.warning, count: sensors?.filter(s => s.status === "warning").length ?? 0, color: "text-yellow-500" },
    { label: t.common.offline, count: sensors?.filter(s => s.status === "offline").length ?? 0, color: "text-muted-foreground" },
  ];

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

  const mapReports = (reports ?? []).map(r => ({
    ...r,
    severity: r.severity as "low" | "medium" | "high",
    reporterName: r.reporterName ?? null,
  }));

  const showDangerBanner = dangerZone && !dangerDismissed;

  const mapLabels = {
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
  };

  return (
    <div className="space-y-4">
      {/* Header row */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">{t.map.title}</h1>
          <p className="text-muted-foreground text-sm mt-1">{t.map.subtitle}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <FloodGuidanceModal />
          <Button
            onClick={handleEmergencyAlert}
            disabled={alertSending}
            className="gap-2 bg-red-600 hover:bg-red-700 text-white border-0 font-semibold shadow-lg shadow-red-600/30"
          >
            <Siren className="h-4 w-4" />
            {alertSending ? t.map.emergencySending : t.map.emergencyButton}
          </Button>
        </div>
      </div>

      {/* Danger banner */}
      {showDangerBanner && (
        <div className="relative rounded-xl border border-red-500/50 bg-gradient-to-r from-red-500/15 to-orange-500/10 p-4 animate-pulse">
          <div className="flex items-start gap-3">
            <div className="shrink-0 w-9 h-9 rounded-full bg-red-500/20 flex items-center justify-center">
              <ShieldAlert className="h-5 w-5 text-red-500" />
            </div>
            <div className="flex-1">
              <p className="font-bold text-red-500 text-base">{t.map.dangerZoneAlert}</p>
              <p className="text-sm text-red-400/90 mt-1">
                {t.map.dangerZoneZone}: <strong>{dangerZone.name}</strong> ({dangerZone.district}) — {t.map.dangerZoneScore}: {dangerZone.riskScore}/100
              </p>
              <p className="text-xs text-red-400/70 mt-1">{t.map.dangerZoneMove}</p>
            </div>
            <button
              onClick={() => setDangerDismissed(true)}
              className="shrink-0 text-red-400/70 hover:text-red-300 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-sm">
        {legend.map(l => (
          <div key={l.label} className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full inline-block" style={{ background: l.color }} />
            <span className="text-muted-foreground">{l.label}</span>
          </div>
        ))}
        <div className="flex items-center gap-2">
          <span className="text-base">💧</span>
          <span className="text-muted-foreground">{t.map.activeFloodLocations}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full inline-block" style={{ background: "#22c55e" }} />
          <span className="text-muted-foreground">{t.map.monitoringSensors}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full inline-block" style={{ background: "#3b82f6" }} />
          <span className="text-muted-foreground">{t.map.userLocation}</span>
        </div>
      </div>

      {/* Two-column layout: sticky map left, scrollable panels right */}
      <div className="flex flex-col lg:flex-row gap-4 items-start">

        {/* Map — sticky on desktop, top-20 = 80px clears the 64px navbar */}
        <div className="w-full lg:flex-1 lg:sticky lg:top-20">
          <Card className="border-border/60 shadow-sm">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-primary" />
                  {t.map.districtRiskZones}
                </CardTitle>
                {userCoords && (
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-blue-500" />
                    {t.map.gpsActive}
                  </span>
                )}
              </div>
            </CardHeader>
            <CardContent className="p-0 pb-0 overflow-hidden rounded-b-lg">
              {zonesLoading || floodsLoading ? (
                <Skeleton className="h-[500px] w-full rounded-none" />
              ) : (
                <LeafletMap
                  riskZones={mapRiskZones}
                  floods={mapFloods}
                  sensors={mapSensors}
                  reports={isAuthority ? mapReports : mapReports}
                  height="500px"
                  showSensors={true}
                  showReports={true}
                  showUserLocation={true}
                  labels={mapLabels}
                  onDangerZoneDetected={handleDangerZoneDetected}
                  onUserLocationUpdate={handleUserLocationUpdate}
                />
              )}
            </CardContent>
          </Card>
        </div>

        {/* Scrollable info panels */}
        <div className="w-full lg:w-80 space-y-4">
          {/* Active floods */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Droplets className="h-4 w-4 text-blue-500" />
                {t.map.activeFloodLocations} ({floods?.length ?? 0})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {floodsLoading ? (
                <div className="space-y-2">{[1, 2, 3].map(i => <Skeleton key={i} className="h-12 w-full" />)}</div>
              ) : floods?.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">{t.map.noActiveFloodEvents}</p>
              ) : (
                <div className="space-y-2">
                  {floods?.map(flood => (
                    <div key={flood.id} className="flex items-center justify-between py-2 border-b last:border-0">
                      <div>
                        <p className="text-sm font-medium">{flood.street}</p>
                        <p className="text-xs text-muted-foreground">{flood.district} · {flood.waterLevelCm} cm</p>
                      </div>
                      <Badge variant="outline" className={`text-xs ${severityBg(flood.severity)}`}>
                        {riskLevelLabel(flood.severity)}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Risk zones */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-orange-500" />
                {t.map.riskZones}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-1 max-h-56 overflow-y-auto">
                {zones?.slice().sort((a, b) => b.riskScore - a.riskScore).map(zone => (
                  <div key={zone.id} className="flex items-center justify-between py-1.5 border-b last:border-0">
                    <div>
                      <p className="text-xs font-medium">{zone.name}</p>
                      <p className="text-xs text-muted-foreground">{zone.district}</p>
                    </div>
                    <Badge variant="outline" className={`text-xs ${severityBg(zone.riskLevel)}`}>
                      {riskLevelLabel(zone.riskLevel)}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Sensor stats */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Radio className="h-4 w-4 text-primary" />
                {t.map.monitoringSensors}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-2">
                {sensorStats.map(s => (
                  <div key={s.label} className="text-center">
                    <p className={`text-xl font-bold ${s.color}`}>{s.count}</p>
                    <p className="text-xs text-muted-foreground">{s.label}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

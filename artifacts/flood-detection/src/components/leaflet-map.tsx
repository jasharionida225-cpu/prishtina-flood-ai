import { useEffect, useRef } from "react";
import type { Map as LeafletMap, LayerGroup, Marker, Circle } from "leaflet";
import "leaflet/dist/leaflet.css";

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

interface FloodMarker {
  id: number;
  location: string;
  street: string;
  district: string;
  lat: number;
  lng: number;
  severity: "low" | "medium" | "high" | "critical";
  waterLevelCm: number;
  status: "active" | "resolved";
}

interface SensorMarker {
  id: number;
  name: string;
  lat: number;
  lng: number;
  status: "normal" | "warning" | "critical" | "offline";
  waterLevelCm: number;
}

interface CitizenReport {
  id: number;
  street: string;
  district: string;
  lat: number;
  lng: number;
  severity: "low" | "medium" | "high";
  description: string;
  reporterName?: string | null;
}

interface MapLabels {
  yourLocation: string;
  inDanger: string;
  safeLocation: string;
  activeFlood: string;
  waterLevel: string;
  riskScore: string;
  sensorStatus: string;
  citizenReport: string;
  reportedBy: string;
  critical: string;
  high: string;
  medium: string;
  low: string;
}

const DEFAULT_LABELS: MapLabels = {
  yourLocation: "Vendndodhja Juaj",
  inDanger: "⚠️ Jeni në zonë rreziku!",
  safeLocation: "✓ Jashtë zonës së rrezikut",
  activeFlood: "⚠️ Përmbytje Aktive",
  waterLevel: "Niveli i ujit",
  riskScore: "Pikë rreziku",
  sensorStatus: "Gjendje",
  citizenReport: "Raport Qytetari",
  reportedBy: "Raportoi",
  critical: "Kritike",
  high: "E Lartë",
  medium: "Mesatare",
  low: "E Ulët",
};

interface LeafletMapProps {
  riskZones?: RiskZone[];
  floods?: FloodMarker[];
  sensors?: SensorMarker[];
  reports?: CitizenReport[];
  height?: string;
  className?: string;
  showSensors?: boolean;
  showReports?: boolean;
  showUserLocation?: boolean;
  labels?: Partial<MapLabels>;
  onDangerZoneDetected?: (zone: RiskZone | null) => void;
  onUserLocationUpdate?: (lat: number, lng: number) => void;
}

const RISK_COLORS: Record<string, string> = {
  critical: "#ef4444",
  high: "#f97316",
  medium: "#eab308",
  low: "#22c55e",
};

// Per-level visual config for risk zone circles
const RISK_ZONE_STYLE: Record<string, {
  fillOpacity: number;
  strokeOpacity: number;
  weight: number;
  dashArray: string | undefined;
  haloOpacity: number;
  haloScale: number;
}> = {
  critical: { fillOpacity: 0.18, strokeOpacity: 0.85, weight: 3,   dashArray: undefined,  haloOpacity: 0.12, haloScale: 1.35 },
  high:     { fillOpacity: 0.14, strokeOpacity: 0.75, weight: 2.5, dashArray: undefined,  haloOpacity: 0.08, haloScale: 1.25 },
  medium:   { fillOpacity: 0.11, strokeOpacity: 0.70, weight: 2,   dashArray: "8 6",      haloOpacity: 0.06, haloScale: 1.20 },
  low:      { fillOpacity: 0.09, strokeOpacity: 0.60, weight: 1.5, dashArray: "4 8",      haloOpacity: 0.05, haloScale: 1.15 },
};

const STATUS_COLORS: Record<string, string> = {
  critical: "#ef4444",
  warning: "#f97316",
  offline: "#6b7280",
  normal: "#22c55e",
};

function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Map a live sensor status to a risk level enum */
function sensorStatusToRisk(status: string): "low" | "medium" | "high" | "critical" {
  if (status === "critical") return "critical";
  if (status === "warning")  return "high";
  if (status === "offline")  return "medium"; // offline = unknown, treat as elevated
  return "low";
}

const RISK_RANK: Record<string, number> = { low: 0, medium: 1, high: 2, critical: 3 };

/**
 * Compute a zone's effective risk from the sensors physically inside its radius.
 * Takes the worst (highest) of: all in-zone sensor statuses and the seeded riskLevel.
 * Guarantees the circle color always ≥ what any single sensor in it reads.
 */
function effectiveZoneRisk(
  zone: RiskZone,
  sensors: SensorMarker[],
): "low" | "medium" | "high" | "critical" {
  const inside = sensors.filter(
    s => haversineMeters(zone.lat, zone.lng, s.lat, s.lng) <= zone.radius,
  );
  if (inside.length === 0) return zone.riskLevel;

  const worstSensor = inside.reduce<"low" | "medium" | "high" | "critical">((acc, s) => {
    const r = sensorStatusToRisk(s.status);
    return RISK_RANK[r] > RISK_RANK[acc] ? r : acc;
  }, "low");

  // Seeded riskLevel acts as a floor (area may have hazards beyond sensors)
  return RISK_RANK[worstSensor] >= RISK_RANK[zone.riskLevel] ? worstSensor : zone.riskLevel;
}

/**
 * Find which zone a sensor belongs to (the smallest enclosing zone).
 * Returns null if the sensor is outside all zones.
 */
function sensorZone(
  sensor: SensorMarker,
  zones: RiskZone[],
): RiskZone | null {
  let best: RiskZone | null = null;
  let bestDist = Infinity;
  for (const z of zones) {
    const d = haversineMeters(z.lat, z.lng, sensor.lat, sensor.lng);
    if (d <= z.radius && d < bestDist) {
      best = z;
      bestDist = d;
    }
  }
  return best;
}

function findDangerZone(lat: number, lng: number, zones: RiskZone[]): RiskZone | null {
  for (const zone of zones) {
    const dist = haversineMeters(lat, lng, zone.lat, zone.lng);
    if (dist <= zone.radius && (zone.riskLevel === "high" || zone.riskLevel === "critical")) {
      return zone;
    }
  }
  return null;
}

export function LeafletMap({
  riskZones = [],
  floods = [],
  sensors = [],
  reports = [],
  height = "450px",
  className = "",
  showSensors = true,
  showReports = false,
  showUserLocation = false,
  labels: labelsProp,
  onDangerZoneDetected,
  onUserLocationUpdate,
}: LeafletMapProps) {
  const lbl: MapLabels = { ...DEFAULT_LABELS, ...labelsProp };
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const layersRef = useRef<LayerGroup | null>(null);
  const userMarkerRef = useRef<Marker | null>(null);
  const userCircleRef = useRef<Circle | null>(null);
  const watchIdRef = useRef<number | null>(null);

  // Keep latest values in refs so callbacks don't go stale
  const riskZonesRef = useRef<RiskZone[]>(riskZones);
  const lastDangerZoneRef = useRef<RiskZone | null>(null);
  const onDangerZoneDetectedRef = useRef(onDangerZoneDetected);
  const onUserLocationUpdateRef = useRef(onUserLocationUpdate);
  const lblRef = useRef<MapLabels>(lbl);

  riskZonesRef.current = riskZones;
  onDangerZoneDetectedRef.current = onDangerZoneDetected;
  onUserLocationUpdateRef.current = onUserLocationUpdate;
  lblRef.current = lbl;

  // ─── Map initialization + geolocation (runs once on mount) ─────────────────
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    let destroyed = false;

    const init = async () => {
      const L = (await import("leaflet")).default;

      if (destroyed || !containerRef.current) return;

      // Guard: if HMR left a stale Leaflet instance on this container, clean it up
      const container = containerRef.current as HTMLDivElement & { _leaflet_id?: number };
      if (container._leaflet_id !== undefined) {
        try {
          // Find and remove the stale map instance
          const staleMap = (L as unknown as { _instances?: Record<number, LeafletMap> })._instances;
          if (staleMap?.[container._leaflet_id]) {
            staleMap[container._leaflet_id].remove();
          }
        } catch {
          // If cleanup fails, delete the ID directly so Leaflet allows re-init
          delete container._leaflet_id;
        }
      }

      // ── Create map ──────────────────────────────────────────────────────────
      const map = L.map(containerRef.current, {
        center: [42.6629, 21.1655],
        zoom: 13,
        zoomControl: true,
        attributionControl: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      mapRef.current = map;
      layersRef.current = L.layerGroup().addTo(map);

      if (destroyed) return;

      // ── Geolocation — starts AFTER map is confirmed ready ───────────────────
      // Starting geolocation here (not in a separate effect) eliminates the race
      // condition where watchPosition fires before mapRef.current is set.
      if (showUserLocation && "geolocation" in navigator) {

        const updateUserMarker = (lat: number, lng: number) => {
          if (!mapRef.current) return;

          const dangerZone = findDangerZone(lat, lng, riskZonesRef.current);
          const inDanger = dangerZone !== null;

          // Only fire callback when the zone actually changes
          if (dangerZone?.id !== lastDangerZoneRef.current?.id) {
            lastDangerZoneRef.current = dangerZone;
            onDangerZoneDetectedRef.current?.(dangerZone);
          }

          onUserLocationUpdateRef.current?.(lat, lng);

          const color = inDanger ? "#ef4444" : "#3b82f6";
          const pulseColor = inDanger ? "rgba(239,68,68,0.4)" : "rgba(59,130,246,0.3)";

          const icon = L.divIcon({
            html: `
              <div style="position:relative;width:24px;height:24px;">
                <div style="
                  position:absolute;inset:0;border-radius:50%;
                  background:${pulseColor};
                  animation:pulse-loc 2s ease-in-out infinite;
                "></div>
                <div style="
                  position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);
                  width:14px;height:14px;border-radius:50%;
                  background:${color};border:2.5px solid white;
                  box-shadow:0 2px 8px rgba(0,0,0,0.4);
                "></div>
              </div>
            `,
            className: "",
            iconSize: [24, 24],
            iconAnchor: [12, 12],
          });

          const l = lblRef.current;
          const popupHtml = `
            <div style="font-family:system-ui;min-width:180px">
              <div style="font-weight:700;font-size:13px;margin-bottom:4px">📍 ${l.yourLocation}</div>
              ${inDanger
                ? `<div style="color:#ef4444;font-size:12px;font-weight:600">${l.inDanger}</div>`
                : `<div style="color:#22c55e;font-size:12px">${l.safeLocation}</div>`
              }
              <div style="font-size:11px;color:#666;margin-top:4px">${lat.toFixed(5)}, ${lng.toFixed(5)}</div>
            </div>
          `;

          if (userMarkerRef.current) {
            userMarkerRef.current.setLatLng([lat, lng]);
            userMarkerRef.current.setIcon(icon);
            userMarkerRef.current.setPopupContent(popupHtml);
          } else {
            userMarkerRef.current = L.marker([lat, lng], { icon, zIndexOffset: 1000 })
              .bindPopup(popupHtml)
              .addTo(map);
          }

          if (userCircleRef.current) {
            userCircleRef.current.setLatLng([lat, lng]);
            userCircleRef.current.setStyle({ fillColor: color, color });
          } else {
            userCircleRef.current = L.circle([lat, lng], {
              radius: 30,
              fillColor: color,
              fillOpacity: 0.15,
              color,
              weight: 1,
              opacity: 0.4,
            }).addTo(map);
          }
        };

        const onError = (err: GeolocationPositionError) => {
          // Log but don't crash — common causes: permission denied, iframe sandboxing
          console.warn("[LeafletMap] Geolocation error:", err.code, err.message);
        };

        const geoOptions: PositionOptions = {
          enableHighAccuracy: true,
          maximumAge: 10000,
          timeout: 15000,
        };

        // Step 1: Get current position immediately for instant marker placement
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            if (!destroyed) updateUserMarker(pos.coords.latitude, pos.coords.longitude);
          },
          onError,
          geoOptions
        );

        // Step 2: Watch for movement and update marker dynamically
        watchIdRef.current = navigator.geolocation.watchPosition(
          (pos) => {
            if (!destroyed) updateUserMarker(pos.coords.latitude, pos.coords.longitude);
          },
          onError,
          geoOptions
        );
      }
    };

    init();

    return () => {
      destroyed = true;
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layersRef.current = null;
        userMarkerRef.current = null;
        userCircleRef.current = null;
        lastDangerZoneRef.current = null;
      }
    };
    // Intentionally empty deps — runs once on mount. Props are accessed via refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ─── Re-render risk zones, floods, sensors, reports when data changes ───────
  useEffect(() => {
    if (!mapRef.current || !layersRef.current) return;

    const updateLayers = async () => {
      const L = (await import("leaflet")).default;
      if (!layersRef.current) return;
      layersRef.current.clearLayers();

      // ── Risk zone circles ──────────────────────────────────────────────────
      // Effective risk is derived from the worst sensor within the zone radius,
      // with the seeded riskLevel as a minimum floor.
      riskZones.forEach(zone => {
        const effRisk = effectiveZoneRisk(zone, sensors);
        const color   = RISK_COLORS[effRisk] || "#6b7280";
        const style   = RISK_ZONE_STYLE[effRisk] ?? RISK_ZONE_STYLE.low;
        const riskLabel = lbl[effRisk as keyof typeof lbl] ?? effRisk;

        // Count sensors inside this zone and their worst status
        const inside = sensors.filter(
          s => haversineMeters(zone.lat, zone.lng, s.lat, s.lng) <= zone.radius,
        );
        const critCount = inside.filter(s => s.status === "critical").length;
        const warnCount = inside.filter(s => s.status === "warning").length;

        const sensorLine = inside.length === 0
          ? `<div style="font-size:11px;color:#888;margin-top:4px">—</div>`
          : `<div style="font-size:11px;color:#555;margin-top:4px;display:flex;gap:8px">
              ${critCount ? `<span style="color:#ef4444;font-weight:600">⬤ ${critCount} kritik</span>` : ""}
              ${warnCount ? `<span style="color:#f97316;font-weight:600">⬤ ${warnCount} paralajmërim</span>` : ""}
              ${(inside.length - critCount - warnCount) > 0 ? `<span style="color:#22c55e">⬤ ${inside.length - critCount - warnCount} normal</span>` : ""}
            </div>`;

        const emoji = effRisk === "critical" ? "🔴" : effRisk === "high" ? "🟠" : effRisk === "medium" ? "🟡" : "🟢";

        const popupHtml = `
          <div style="font-family:system-ui;min-width:210px;overflow:hidden;border-radius:6px">
            <div style="background:${color};padding:8px 12px;margin:-1px -1px 0;display:flex;align-items:center;gap:8px">
              <span style="font-size:13px">${emoji}</span>
              <span style="font-weight:700;font-size:13px;color:#fff;flex:1">${zone.name}</span>
              <span style="font-size:10px;font-weight:700;background:rgba(0,0,0,0.25);color:#fff;padding:2px 7px;border-radius:9999px;text-transform:uppercase;letter-spacing:0.04em">${riskLabel}</span>
            </div>
            <div style="padding:10px 12px">
              <div style="font-size:12px;color:#666;margin-bottom:6px">${zone.district}</div>
              <div style="display:flex;align-items:center;justify-content:space-between;background:#f5f5f5;border-radius:4px;padding:5px 8px;margin-bottom:6px">
                <span style="font-size:11px;color:#555">${lbl.riskScore}</span>
                <span style="font-weight:700;font-size:13px;color:${color}">${zone.riskScore.toFixed(0)}<span style="font-size:10px;color:#999;font-weight:400">/100</span></span>
              </div>
              <div style="font-size:11px;color:#777;border-top:1px solid #eee;padding-top:6px">
                📡 ${inside.length} sensor${inside.length !== 1 ? "ë" : ""} aktiv${inside.length !== 1 ? "ë" : ""}
                ${sensorLine}
              </div>
            </div>
          </div>`;

        // Outer halo — faint dotted ring, not interactive
        L.circle([zone.lat, zone.lng], {
          radius: zone.radius * style.haloScale,
          fillColor: color,
          fillOpacity: style.haloOpacity,
          color,
          weight: 1,
          opacity: style.haloOpacity * 1.8,
          dashArray: "3 10",
          interactive: false,
          className: `zone-halo-${effRisk}`,
        }).addTo(layersRef.current!);

        // Inner zone — styled stroke + fill, clickable popup
        L.circle([zone.lat, zone.lng], {
          radius: zone.radius,
          fillColor: color,
          fillOpacity: style.fillOpacity,
          color,
          weight: style.weight,
          opacity: style.strokeOpacity,
          dashArray: style.dashArray,
          className: `zone-inner-${effRisk}`,
        })
          .bindPopup(popupHtml, { maxWidth: 270 })
          .addTo(layersRef.current!);
      });

      // Active flood markers
      floods.filter(f => f.status === "active").forEach(flood => {
        const color = RISK_COLORS[flood.severity] || "#6b7280";
        const icon = L.divIcon({
          html: `<div style="
            width:32px;height:32px;border-radius:50%;
            background:${color};border:3px solid white;
            box-shadow:0 2px 8px rgba(0,0,0,0.4);
            display:flex;align-items:center;justify-content:center;
            font-size:14px;
          ">💧</div>`,
          className: "",
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        });
        L.marker([flood.lat, flood.lng], { icon })
          .bindPopup(`
            <div style="font-family:system-ui;min-width:200px">
              <div style="font-weight:700;font-size:13px;margin-bottom:4px">${lbl.activeFlood}</div>
              <div style="font-size:12px;font-weight:600;margin-bottom:2px">${flood.street}</div>
              <div style="font-size:11px;color:#666;margin-bottom:6px">${flood.district}</div>
              <div style="font-size:12px;margin-bottom:2px">
                <span style="color:${color};font-weight:700">${lbl[flood.severity as keyof typeof lbl] ?? flood.severity}</span>
              </div>
              <div style="font-size:12px">${lbl.waterLevel}: <strong>${flood.waterLevelCm} cm</strong></div>
            </div>
          `)
          .addTo(layersRef.current!);
      });

      // ── Sensor markers ────────────────────────────────────────────────────
      // Inner dot  → sensor's own real-time status colour.
      // Outer ring → the sensor's own status mapped to a risk colour
      //   (same colour family as the dot). This guarantees that the ring
      //   never contradicts the dot (e.g. green dot + red ring is impossible).
      // Zone context is still shown in the popup, not on the marker itself.
      if (showSensors) {
        sensors.forEach(sensor => {
          const dotColor  = STATUS_COLORS[sensor.status] || "#6b7280";
          const zone      = sensorZone(sensor, riskZones);
          const zoneRisk  = zone ? effectiveZoneRisk(zone, sensors) : null;
          // Derive ring colour from this sensor's own risk level, not the zone's
          // aggregate risk, so dot and ring always tell the same story.
          const ownRisk   = sensorStatusToRisk(sensor.status);
          const ringColor = sensor.status === "offline"
            ? dotColor  // offline → keep gray ring, avoid yellow/medium mismatch
            : RISK_COLORS[ownRisk] || dotColor;
          const showRing  = !!zone;

          // Outer size: 20px with zone-risk ring; 14px plain when outside all zones
          const outerSize = showRing ? 20 : 14;
          const innerSize = 10;
          const anchor    = Math.floor(outerSize / 2);

          const iconHtml = showRing
            ? `<div style="
                width:${outerSize}px;height:${outerSize}px;border-radius:50%;
                background:${ringColor};
                box-shadow:0 0 0 1.5px rgba(255,255,255,0.8), 0 2px 6px rgba(0,0,0,0.35);
                display:flex;align-items:center;justify-content:center;
              ">
                <div style="
                  width:${innerSize}px;height:${innerSize}px;border-radius:50%;
                  background:${dotColor};
                  border:1.5px solid rgba(255,255,255,0.9);
                "></div>
              </div>`
            : `<div style="
                width:${outerSize}px;height:${outerSize}px;border-radius:50%;
                background:${dotColor};border:2px solid white;
                box-shadow:0 1px 4px rgba(0,0,0,0.4);
              "></div>`;

          const statusLabel = lbl[sensor.status as keyof typeof lbl] ?? sensor.status;
          const zoneRiskLabel = zoneRisk ? (lbl[zoneRisk as keyof typeof lbl] ?? zoneRisk) : "—";

          const popupHtml = `
            <div style="font-family:system-ui;min-width:175px">
              <div style="font-weight:700;font-size:12px;margin-bottom:6px;display:flex;align-items:center;gap:6px">
                <span style="width:9px;height:9px;border-radius:50%;background:${dotColor};display:inline-block;flex-shrink:0"></span>
                📡 ${sensor.name}
              </div>
              <div style="font-size:11px;margin-bottom:2px">
                ${lbl.sensorStatus}:
                <span style="color:${dotColor};font-weight:600"> ${statusLabel}</span>
              </div>
              <div style="font-size:11px;margin-bottom:6px">
                ${lbl.waterLevel}: <strong>${sensor.waterLevelCm} cm</strong>
              </div>
              ${zone ? `
              <div style="font-size:10px;color:#888;border-top:1px solid #eee;padding-top:5px;display:flex;align-items:center;gap:4px">
                <span style="width:7px;height:7px;border-radius:50%;background:${ringColor};display:inline-block"></span>
                ${zone.name} — ${zoneRiskLabel}
              </div>` : ""}
            </div>`;

          const icon = L.divIcon({
            html: iconHtml,
            className: "",
            iconSize: [outerSize, outerSize],
            iconAnchor: [anchor, anchor],
          });

          L.marker([sensor.lat, sensor.lng], { icon })
            .bindPopup(popupHtml, { maxWidth: 220 })
            .addTo(layersRef.current!);
        });
      }

      // Citizen report markers
      if (showReports) {
        reports.forEach(report => {
          const color = RISK_COLORS[report.severity] || "#6b7280";
          const icon = L.divIcon({
            html: `<div style="
              width:24px;height:24px;border-radius:4px;
              background:${color};border:2px solid white;
              box-shadow:0 2px 6px rgba(0,0,0,0.4);
              display:flex;align-items:center;justify-content:center;
              font-size:12px;
            ">📍</div>`,
            className: "",
            iconSize: [24, 24],
            iconAnchor: [12, 12],
          });
          L.marker([report.lat, report.lng], { icon })
            .bindPopup(`
              <div style="font-family:system-ui;min-width:180px">
                <div style="font-weight:700;font-size:12px;margin-bottom:4px">${lbl.citizenReport}</div>
                <div style="font-size:11px;font-weight:600">${report.street}, ${report.district}</div>
                <div style="font-size:11px;color:#666;margin:4px 0">${report.description.slice(0, 100)}...</div>
                <div style="font-size:11px">${lbl.reportedBy}: ${report.reporterName ?? "—"}</div>
              </div>
            `)
            .addTo(layersRef.current!);
        });
      }
    };

    updateLayers();
  }, [riskZones, floods, sensors, reports, showSensors, showReports]);

  return (
    <>
      <style>{`
        /* User location pulse */
        @keyframes pulse-loc {
          0%, 100% { transform: scale(1); opacity: 0.7; }
          50% { transform: scale(2.2); opacity: 0; }
        }

        /* Risk zone stroke animations — applied to SVG <path> via Leaflet className */
        @keyframes zone-stroke-critical {
          0%, 100% { stroke-opacity: 0.85; }
          50%       { stroke-opacity: 0.30; }
        }
        @keyframes zone-stroke-high {
          0%, 100% { stroke-opacity: 0.75; }
          50%       { stroke-opacity: 0.28; }
        }
        @keyframes zone-halo-critical {
          0%, 100% { fill-opacity: 0.12; stroke-opacity: 0.18; }
          50%       { fill-opacity: 0.06; stroke-opacity: 0.08; }
        }
        @keyframes zone-halo-high {
          0%, 100% { fill-opacity: 0.08; stroke-opacity: 0.12; }
          50%       { fill-opacity: 0.04; stroke-opacity: 0.06; }
        }

        /* Leaflet applies className directly to the SVG <path> element */
        .zone-inner-critical { animation: zone-stroke-critical 2s ease-in-out infinite; }
        .zone-inner-high     { animation: zone-stroke-high     3s ease-in-out infinite; }
        .zone-halo-critical  { animation: zone-halo-critical   2s ease-in-out infinite; }
        .zone-halo-high      { animation: zone-halo-high       3s ease-in-out infinite; }
      `}</style>
      <div
        ref={containerRef}
        style={{ height, width: "100%", isolation: "isolate" }}
        className={`rounded-lg overflow-hidden ${className}`}
      />
    </>
  );
}

import { useLanguage } from "@/contexts/language-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CloudRain, Wind, Droplets, Thermometer, ExternalLink } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

interface LiveWeatherData {
  source: string;
  location: { name: string; lat: number; lng: number };
  current: {
    temperature: number;
    feelsLike: number;
    humidity: number;
    precipitation: number;
    rain: number;
    windSpeed: number;
    windDirection: number;
    condition: string;
  };
  forecast: Array<{
    date: string;
    tempMax: number;
    tempMin: number;
    precipitationSum: number;
    condition: string;
  }>;
}

function windArrow(deg: number) {
  const dirs = ["V","VL","L","JL","J","JP","P","VP"];
  return dirs[Math.round(deg / 45) % 8];
}

export function LiveWeatherWidget() {
  const { t } = useLanguage();

  const { data, isLoading, isError } = useQuery<LiveWeatherData>({
    queryKey: ["weather-live"],
    queryFn: async () => {
      const res = await fetch("/api/weather/live");
      if (!res.ok) throw new Error("Failed to fetch live weather");
      return res.json();
    },
    staleTime: 5 * 60 * 1000,
    refetchInterval: 10 * 60 * 1000,
  });

  return (
    <Card className="shadow-sm border-border/60">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-sky-500/10 flex items-center justify-center">
              <CloudRain className="h-3.5 w-3.5 text-sky-500" />
            </div>
            {t.citizen.liveWeather}
          </CardTitle>
          <a
            href="https://open-meteo.com"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            Open-Meteo
            <ExternalLink className="h-2.5 w-2.5" />
          </a>
        </div>
        {data && (
          <p className="text-xs text-muted-foreground">{data.location.name} · {data.current.condition}</p>
        )}
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[1,2,3,4].map(i => <Skeleton key={i} className="h-14 w-full" />)}
          </div>
        ) : isError ? (
          <p className="text-sm text-muted-foreground text-center py-4">{t.common.error}</p>
        ) : data ? (
          <div className="space-y-4">
            {/* Current stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-lg bg-muted/40 border border-border/40 px-3 py-2.5">
                <div className="flex items-center gap-1.5 mb-1">
                  <Thermometer className="h-3 w-3 text-orange-400" />
                  <span className="text-xs text-muted-foreground">{t.citizen.temperature}</span>
                </div>
                <p className="text-lg font-bold">{data.current.temperature.toFixed(1)}°C</p>
                <p className="text-xs text-muted-foreground">{t.citizen.feelsLike} {data.current.feelsLike.toFixed(1)}°</p>
              </div>

              <div className="rounded-lg bg-muted/40 border border-border/40 px-3 py-2.5">
                <div className="flex items-center gap-1.5 mb-1">
                  <CloudRain className="h-3 w-3 text-blue-400" />
                  <span className="text-xs text-muted-foreground">{t.citizen.precipitation}</span>
                </div>
                <p className="text-lg font-bold">{data.current.precipitation.toFixed(1)} mm</p>
                <p className="text-xs text-muted-foreground">{t.citizen.rainfall}</p>
              </div>

              <div className="rounded-lg bg-muted/40 border border-border/40 px-3 py-2.5">
                <div className="flex items-center gap-1.5 mb-1">
                  <Droplets className="h-3 w-3 text-cyan-400" />
                  <span className="text-xs text-muted-foreground">{t.citizen.humidity}</span>
                </div>
                <p className="text-lg font-bold">{data.current.humidity}%</p>
                <p className="text-xs text-muted-foreground">{t.citizen.humidity}</p>
              </div>

              <div className="rounded-lg bg-muted/40 border border-border/40 px-3 py-2.5">
                <div className="flex items-center gap-1.5 mb-1">
                  <Wind className="h-3 w-3 text-slate-400" />
                  <span className="text-xs text-muted-foreground">{t.citizen.windSpeed}</span>
                </div>
                <p className="text-lg font-bold">{data.current.windSpeed.toFixed(0)} km/h</p>
                <p className="text-xs text-muted-foreground">{windArrow(data.current.windDirection)}</p>
              </div>
            </div>

            {/* 3-day forecast */}
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-2">{t.citizen.forecast}</p>
              <div className="grid grid-cols-3 gap-2">
                {data.forecast.map((day, i) => {
                  const date = new Date(day.date);
                  const label = i === 0 ? t.citizen.today : date.toLocaleDateString("sq-AL", { weekday: "short" });
                  const rainRisk = day.precipitationSum > 5 ? "text-blue-500" : day.precipitationSum > 0 ? "text-sky-400" : "text-green-400";
                  return (
                    <div key={day.date} className="rounded-lg border border-border/40 bg-muted/20 px-2 py-2 text-center">
                      <p className="text-xs font-medium text-muted-foreground capitalize">{label}</p>
                      <p className="text-sm font-bold mt-0.5">{day.tempMax.toFixed(0)}° / {day.tempMin.toFixed(0)}°</p>
                      <p className={`text-xs mt-0.5 ${rainRisk}`}>{day.precipitationSum.toFixed(1)} mm</p>
                      <p className="text-xs text-muted-foreground truncate mt-0.5">{day.condition}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

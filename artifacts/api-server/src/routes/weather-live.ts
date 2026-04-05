import { Router, type IRouter } from "express";

const router: IRouter = Router();

// Prishtina, Kosovo coordinates
const LAT = 42.6629;
const LNG = 21.1655;

/**
 * GET /api/weather/live
 * Fetches real-time weather and 3-day forecast for Prishtina from Open-Meteo.
 * Open-Meteo is a free, no-API-key-required weather API.
 * Docs: https://open-meteo.com/en/docs
 */
router.get("/weather/live", async (_req, res): Promise<void> => {
  try {
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.searchParams.set("latitude", String(LAT));
    url.searchParams.set("longitude", String(LNG));
    url.searchParams.set("current", [
      "temperature_2m",
      "apparent_temperature",
      "precipitation",
      "rain",
      "weather_code",
      "wind_speed_10m",
      "wind_direction_10m",
      "relative_humidity_2m",
    ].join(","));
    url.searchParams.set("daily", [
      "temperature_2m_max",
      "temperature_2m_min",
      "precipitation_sum",
      "weather_code",
      "wind_speed_10m_max",
    ].join(","));
    url.searchParams.set("forecast_days", "3");
    url.searchParams.set("timezone", "Europe/Belgrade");

    const response = await fetch(url.toString());
    if (!response.ok) {
      throw new Error(`Open-Meteo responded with ${response.status}`);
    }

    const data = await response.json() as any;
    const c = data.current;
    const d = data.daily;

    const wmoDescription = (code: number): string => {
      if (code === 0) return "Clear sky";
      if (code <= 3) return "Partly cloudy";
      if (code <= 9) return "Foggy";
      if (code <= 19) return "Drizzle";
      if (code <= 29) return "Rain";
      if (code <= 39) return "Snow";
      if (code <= 49) return "Freezing drizzle";
      if (code <= 59) return "Drizzle";
      if (code <= 69) return "Rain";
      if (code <= 79) return "Snow";
      if (code <= 84) return "Rain showers";
      if (code <= 94) return "Thunderstorm";
      return "Thunderstorm with hail";
    };

    const result = {
      source: "Open-Meteo (open-meteo.com)",
      location: { name: "Prishtinë, Kosovë", lat: LAT, lng: LNG },
      current: {
        temperature: c.temperature_2m,
        feelsLike: c.apparent_temperature,
        humidity: c.relative_humidity_2m,
        precipitation: c.precipitation,
        rain: c.rain,
        windSpeed: c.wind_speed_10m,
        windDirection: c.wind_direction_10m,
        weatherCode: c.weather_code,
        condition: wmoDescription(c.weather_code),
        time: c.time,
      },
      forecast: (d.time as string[]).map((date: string, i: number) => ({
        date,
        tempMax: d.temperature_2m_max[i],
        tempMin: d.temperature_2m_min[i],
        precipitationSum: d.precipitation_sum[i],
        weatherCode: d.weather_code[i],
        condition: wmoDescription(d.weather_code[i]),
        windSpeedMax: d.wind_speed_10m_max[i],
      })),
    };

    res.json(result);
  } catch (err: any) {
    res.status(503).json({ error: "Could not fetch live weather", detail: err.message });
  }
});

export default router;

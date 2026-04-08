import { useState } from "react";

const CONDITIONS = {
  0:  { label: "Clear Sky",                 icon: "☀️",  grad: "from-orange-950 via-gray-900 to-gray-950" },
  1:  { label: "Mainly Clear",              icon: "🌤️",  grad: "from-orange-950 via-gray-900 to-gray-950" },
  2:  { label: "Partly Cloudy",             icon: "⛅",  grad: "from-slate-800 via-gray-900 to-gray-950" },
  3:  { label: "Overcast",                  icon: "☁️",  grad: "from-slate-800 via-gray-900 to-gray-950" },
  45: { label: "Foggy",                     icon: "🌫️",  grad: "from-slate-700 via-gray-900 to-gray-950" },
  48: { label: "Icy Fog",                   icon: "🌫️",  grad: "from-slate-700 via-gray-900 to-gray-950" },
  51: { label: "Light Drizzle",             icon: "🌦️",  grad: "from-blue-950 via-gray-900 to-gray-950" },
  53: { label: "Drizzle",                   icon: "🌦️",  grad: "from-blue-950 via-gray-900 to-gray-950" },
  55: { label: "Heavy Drizzle",             icon: "🌧️",  grad: "from-blue-950 via-gray-900 to-gray-950" },
  61: { label: "Light Rain",                icon: "🌧️",  grad: "from-blue-950 via-gray-900 to-gray-950" },
  63: { label: "Rain",                      icon: "🌧️",  grad: "from-blue-950 via-gray-900 to-gray-950" },
  65: { label: "Heavy Rain",                icon: "🌧️",  grad: "from-blue-950 via-gray-900 to-gray-950" },
  71: { label: "Light Snow",                icon: "🌨️",  grad: "from-sky-950 via-gray-900 to-gray-950" },
  73: { label: "Snow",                      icon: "❄️",  grad: "from-sky-950 via-gray-900 to-gray-950" },
  75: { label: "Heavy Snow",                icon: "❄️",  grad: "from-sky-950 via-gray-900 to-gray-950" },
  80: { label: "Rain Showers",              icon: "🌦️",  grad: "from-blue-950 via-gray-900 to-gray-950" },
  81: { label: "Showers",                   icon: "🌧️",  grad: "from-blue-950 via-gray-900 to-gray-950" },
  82: { label: "Violent Showers",           icon: "⛈️",  grad: "from-violet-950 via-gray-900 to-gray-950" },
  95: { label: "Thunderstorm",              icon: "⛈️",  grad: "from-violet-950 via-gray-900 to-gray-950" },
  96: { label: "Thunderstorm + Hail",       icon: "⛈️",  grad: "from-violet-950 via-gray-900 to-gray-950" },
  99: { label: "Thunderstorm + Heavy Hail", icon: "⛈️",  grad: "from-violet-950 via-gray-900 to-gray-950" },
};

function getCondition(code) {
  return CONDITIONS[code] ?? { label: "Unknown", icon: "🌡️", grad: "from-gray-800 via-gray-900 to-gray-950" };
}

function getDayLabel(dateStr, index) {
  if (index === 0) return "Today";
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  // dateStr is "YYYY-MM-DD" — parse as local date to avoid UTC offset shifting the day
  const [y, m, d] = dateStr.split("-").map(Number);
  return days[new Date(y, m - 1, d).getDay()];
}

function StatCard({ label, value, unit }) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-5 flex flex-col items-center gap-1">
      <p className="text-xs font-medium uppercase tracking-widest text-gray-500">{label}</p>
      <p className="text-3xl font-semibold text-white leading-none mt-1">
        {value}
        <span className="text-base font-normal text-gray-400 ml-1">{unit}</span>
      </p>
    </div>
  );
}

export default function WeatherDashboard() {
  const [city, setCity] = useState("");
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleSearch(e) {
    e.preventDefault();
    const query = city.trim();
    if (!query) return;

    setLoading(true);
    setError(null);
    setWeather(null);

    try {
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`
      );
      const geoData = await geoRes.json();

      if (!geoData.results?.length) {
        throw new Error(`City "${query}" not found.`);
      }

      const { latitude, longitude, name, country } = geoData.results[0];

      const weatherRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
          `&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code` +
          `&daily=temperature_2m_max,temperature_2m_min,weather_code` +
          `&hourly=temperature_2m,weather_code` +
          `&temperature_unit=celsius&wind_speed_unit=kmh&timezone=auto`
      );
      const weatherData = await weatherRes.json();
      const c = weatherData.current;
      const d = weatherData.daily;
      const h = weatherData.hourly;

      const forecast = d.time.slice(0, 7).map((dateStr, i) => ({
        day: getDayLabel(dateStr, i),
        icon: getCondition(d.weather_code[i]).icon,
        low: Math.round(d.temperature_2m_min[i]),
        high: Math.round(d.temperature_2m_max[i]),
      }));

      // current.time is "YYYY-MM-DDTHH:MM" in the city's local timezone
      // hourly times are "YYYY-MM-DDTHH:00" — compare the first 13 chars (up to the hour)
      const currentHour = c.time.substring(0, 13);
      const hourly = h.time
        .map((t, i) => ({ time: t, temp: Math.round(h.temperature_2m[i]), code: h.weather_code[i] }))
        .filter((entry) => entry.time.substring(0, 13) >= currentHour)
        .slice(0, 24)
        .map((entry, i) => {
          const hour = parseInt(entry.time.substring(11, 13), 10);
          const label = i === 0 ? "Now" : hour === 0 ? "12 AM" : hour < 12 ? `${hour} AM` : hour === 12 ? "12 PM" : `${hour - 12} PM`;
          return { label, icon: getCondition(entry.code).icon, temp: entry.temp };
        });

      setWeather({
        city: name,
        country,
        temperature: Math.round(c.temperature_2m),
        tempHigh: Math.round(d.temperature_2m_max[0]),
        tempLow: Math.round(d.temperature_2m_min[0]),
        humidity: c.relative_humidity_2m,
        windSpeed: Math.round(c.wind_speed_10m),
        conditionCode: c.weather_code,
        forecast,
        hourly,
      });
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  const condition = weather ? getCondition(weather.conditionCode) : null;

  return (
    <div className="min-h-screen bg-gray-950 flex items-start justify-center p-6 pt-16">
      <div className="w-full max-w-3xl">

        {/* Header */}
        <h1 className="text-3xl font-bold text-white text-center mb-10 tracking-tight">
          Weather
        </h1>

        {/* Search bar */}
        <form onSubmit={handleSearch} className="flex gap-2 mb-6">
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Enter city name..."
            className="flex-1 bg-white/5 text-white placeholder-gray-600 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
          />
          <button
            type="submit"
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-500 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold px-5 py-3 rounded-xl text-sm transition-all"
          >
            {loading ? "…" : "Search"}
          </button>
        </form>

        {/* Error */}
        {error && (
          <div className="bg-red-950 border border-red-800/60 text-red-400 rounded-xl px-4 py-3 text-sm text-center mb-4">
            {error}
          </div>
        )}

        {/* Cards row + hourly */}
        {weather && condition && (
          <>
          <div className="flex gap-4 items-stretch">

            {/* Main weather card */}
            <div className={`flex-1 bg-gradient-to-b ${condition.grad} border border-white/10 rounded-3xl overflow-hidden shadow-2xl`}>

              {/* Location */}
              <div className="pt-8 px-6 text-center">
                <p className="text-gray-500 text-xs font-medium uppercase tracking-widest">
                  {weather.country}
                </p>
                <h2 className="text-2xl font-bold text-white mt-1">{weather.city}</h2>
              </div>

              {/* Icon */}
              <div className="mt-5 text-center text-9xl leading-none select-none">
                {condition.icon}
              </div>

              {/* Condition label */}
              <p className="text-center text-gray-400 text-sm font-medium mt-3">
                {condition.label}
              </p>

              {/* Temperature */}
              <div className="mt-1 flex items-start justify-center">
                <span className="text-white font-thin leading-none" style={{ fontSize: "9rem" }}>
                  {weather.temperature}
                </span>
                <span className="text-gray-400 text-3xl font-light mt-8 ml-1">°C</span>
              </div>

              {/* High / Low */}
              <p className="text-center text-gray-400 text-sm font-medium -mt-2">
                L: {weather.tempLow}° &nbsp; H: {weather.tempHigh}°
              </p>

              {/* Divider */}
              <div className="mx-6 mt-4 border-t border-white/10" />

              {/* Stats */}
              <div className="grid grid-cols-2 gap-3 p-6">
                <StatCard label="Humidity" value={weather.humidity} unit="%" />
                <StatCard label="Wind" value={weather.windSpeed} unit="km/h" />
              </div>
            </div>

            {/* 7-day forecast panel */}
            <div className="w-48 bg-gray-900 border border-white/10 rounded-3xl shadow-2xl flex flex-col justify-between py-4 px-3">
              <p className="text-xs font-medium uppercase tracking-widest text-gray-500 text-center mb-2">
                7-Day Forecast
              </p>
              {weather.forecast.map((item, i) => (
                <div key={i}>
                  <div className="flex items-center justify-between px-2 py-2">
                    <span className="text-gray-300 text-sm font-medium w-10">{item.day}</span>
                    <span className="text-xl leading-none select-none">{item.icon}</span>
                    <div className="flex gap-2 text-sm">
                      <span className="text-gray-500">L:{item.low}°</span>
                      <span className="text-white font-medium">H:{item.high}°</span>
                    </div>
                  </div>
                  {i < weather.forecast.length - 1 && (
                    <div className="border-t border-white/5 mx-2" />
                  )}
                </div>
              ))}
            </div>

          </div>

          {/* Hourly forecast strip */}
          <div className="mt-4 bg-gray-900 border border-white/10 rounded-3xl shadow-2xl px-4 py-4">
            <p className="text-xs font-medium uppercase tracking-widest text-gray-500 mb-3 px-2">
              Hourly Forecast
            </p>
            <div className="flex gap-1 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
              {weather.hourly.map((item, i) => (
                <div key={i} className="flex flex-col items-center gap-1 px-3 py-2 rounded-2xl flex-shrink-0 bg-white/5">
                  <span className="text-gray-400 text-xs font-medium">{item.label}</span>
                  <span className="text-2xl leading-none select-none">{item.icon}</span>
                  <span className="text-white text-sm font-semibold">{item.temp}°</span>
                </div>
              ))}
            </div>
          </div>

          </>
        )}
      </div>
    </div>
  );
}

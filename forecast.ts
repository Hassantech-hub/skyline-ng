export const cities = {
  Lagos: [6.45, 3.39],
  Abuja: [9.08, 7.4],
  Kano: [12, 8.59],
  Ibadan: [7.38, 3.95],
  Enugu: [6.45, 7.5],
  'Port Harcourt': [4.81, 7.05],
} as const;
export type City = keyof typeof cities;

export function endpoint(city: City) {
  const [latitude, longitude] = cities[city];
  return (
    'https://api.open-meteo.com/v1/forecast?latitude=' +
    latitude +
    '&longitude=' +
    longitude +
    '&timezone=Africa%2FLagos&forecast_days=6' +
    '&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day' +
    '&hourly=temperature_2m,precipitation_probability' +
    '&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code'
  );
}

function num(n: unknown): number {
  if (typeof n !== 'number' || !Number.isFinite(n)) throw Error('Invalid reading');
  return n;
}
function stamp(value: unknown, day = false): string {
  const pattern = day ? /^\d{4}-\d\d-\d\d$/ : /^\d{4}-\d\d-\d\dT\d\d:\d\d$/;
  if (typeof value !== 'string' || !pattern.test(value) || !Number.isFinite(Date.parse(value)))
    throw Error('Invalid time');
  return value;
}
function group(x: unknown): Record<string, unknown> {
  if (!x || typeof x !== 'object') throw Error('Missing data');
  return x as Record<string, unknown>;
}
function series(x: unknown): unknown[] {
  if (!Array.isArray(x)) throw Error('Missing series');
  return x;
}
export function parse(body: unknown) {
  const data = group(body),
    c = group(data.current),
    h = group(data.hourly),
    d = group(data.daily);
  const time = stamp(c.time);
  const hours = series(h.time)
    .map((v, i) => ({
      time: stamp(v),
      temp: num(series(h.temperature_2m)[i]),
      rain: num(series(h.precipitation_probability)[i]),
    }))
    .filter((x) => x.time > time)
    .slice(0, 12);
  const days = series(d.time)
    .slice(0, 5)
    .map((v, i) => ({
      date: stamp(v, true),
      high: num(series(d.temperature_2m_max)[i]),
      low: num(series(d.temperature_2m_min)[i]),
      rain: num(series(d.precipitation_probability_max)[i]),
      code: num(series(d.weather_code)[i]),
    }));
  if (hours.length !== 12 || days.length !== 5 || days[0].date !== time.slice(0, 10))
    throw Error('Short forecast');
  return {
    time,
    hours,
    days,
    temp: num(c.temperature_2m),
    feels: num(c.apparent_temperature),
    wind: num(c.wind_speed_10m),
    humidity: num(c.relative_humidity_2m),
    day: num(c.is_day) === 1,
    code: num(c.weather_code),
  };
}
export type Forecast = ReturnType<typeof parse>;
export function weather(code: number, day = true) {
  if (code === 0) return day ? 'Clear sky' : 'Clear night';
  if (code === 1) return 'Mainly clear';
  if (code === 2) return 'Partly cloudy';
  if (code === 3) return 'Overcast';
  if ([45, 48].includes(code)) return 'Fog';
  if (code >= 51 && code <= 57) return 'Drizzle';
  if (code >= 61 && code <= 67) return 'Rain';
  if ([80, 81, 82].includes(code)) return 'Showers';
  if (code >= 95 && code <= 99) return 'Thunderstorms';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'Snow';
  return 'Weather code ' + code;
}
export function degrees(c: number, f: boolean) {
  return Math.round(f ? (c * 9) / 5 + 32 : c) + '°';
}
export function weekday(date: string) {
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(date + 'T12:00:00Z').getUTCDay()];
}

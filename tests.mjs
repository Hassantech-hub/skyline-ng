import test from 'node:test';
import assert from 'node:assert/strict';
import { cities, degrees, endpoint, parse, weather, weekday } from './forecast.ts';
import sample from './sample.json' with { type: 'json' };

test('each city has distinct coordinates, WAT and a six-day response window', () => {
  const urls = Object.keys(cities).map(endpoint);
  assert.equal(new Set(urls).size, 6);
  for (const url of urls) {
    const u = new URL(url);
    assert.equal(u.origin, 'https://api.open-meteo.com');
    assert.equal(u.searchParams.get('timezone'), 'Africa/Lagos');
    assert.equal(u.searchParams.get('forecast_days'), '6');
  }
});
test('use a recorded Open-Meteo response with future hours only', () => {
  const result = parse(sample);
  assert.equal(result.hours.length, 12);
  assert.equal(result.days.length, 5);
  assert(result.hours.every((h) => h.time > result.time));
  assert.equal(result.temp, sample.current.temperature_2m);
});
test('a late forecast crosses midnight without dropping hours', () => {
  const data = structuredClone(sample);
  data.current.time = data.daily.time[0] + 'T23:45';
  const result = parse(data);
  assert.equal(result.hours[0].time, data.daily.time[1] + 'T00:00');
  assert.equal(result.hours[11].time, data.daily.time[1] + 'T11:00');
});
test('reject missing data instead of converting null to zero', () => {
  for (const value of [
    {},
    null,
    { ...sample, current: {} },
    { ...sample, daily: { ...sample.daily, time: [] } },
    { ...sample, hourly: { ...sample.hourly, temperature_2m: [null] } },
    { ...sample, current: { ...sample.current, temperature_2m: null } },
  ])
    assert.throws(() => parse(value));
});
test('conversion, day labels and WMO codes', () => {
  assert.equal(degrees(0, true), '32°');
  assert.equal(degrees(29.7, false), '30°');
  assert.equal(weekday('2026-12-30'), 'Wed');
  assert.equal(weather(0, false), 'Clear night');
  assert.equal(weather(95), 'Thunderstorms');
  assert.equal(weather(80), 'Showers');
});

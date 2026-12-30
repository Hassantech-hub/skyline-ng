import React, { useEffect, useState } from 'react';
import {
  AppState,
  Linking,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { cities, City, degrees, endpoint, Forecast, parse, weather, weekday } from './forecast';
import { Horizon } from './Horizon';
import sample from './sample.json';

const ivory = '#f9f4ea',
  navy = '#101827',
  soft = '#b7c6db',
  gold = '#ffcc79',
  panel = '#192638';
type Reading = { city: City; data: Forecast; source: 'Saved' | 'Example' | 'Online' };
const example: Reading = { city: 'Lagos', data: parse(sample), source: 'Example' };
const cityList = Object.keys(cities) as City[];

function Dashboard() {
  const [city, select] = useState<City>('Lagos');
  const [f, unit] = useState(false);
  const [tick, refresh] = useState(0);
  const [reading, setReading] = useState<Reading | null>(null);
  const [state, status] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [hour, setHour] = useState(0);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') refresh((t) => t + 1);
    });
    const interval = setInterval(() => refresh((t) => t + 1), 15 * 60 * 1000);
    return () => {
      sub.remove();
      clearInterval(interval);
    };
  }, []);
  useEffect(() => {
    let active = true,
      online = false;
    const ctrl = new AbortController();
    const key = 'skyline-v1-' + city;
    const timer = setTimeout(() => ctrl.abort(), 18000);
    status('loading');
    setHour(0);
    setReading((old) =>
      old?.city === city && old.source !== 'Example' ? { ...old, source: 'Saved' } : null,
    );
    AsyncStorage.getItem(key)
      .then((value) => {
        if (active && !online && value)
          setReading({ city, data: parse(JSON.parse(value)), source: 'Saved' });
      })
      .catch(() => {
        /* An invalid local entry must not block a live update. */
      });
    (async () => {
      try {
        const response = await fetch(endpoint(city), { signal: ctrl.signal });
        if (!response.ok) throw Error(String(response.status));
        const body = await response.json();
        const data = parse(body);
        if (!active) return;
        online = true;
        setReading({ city, data, source: 'Online' });
        status('ready');
        AsyncStorage.setItem(key, JSON.stringify(body)).catch(() => {});
      } catch {
        if (active) status('failed');
      } finally {
        clearTimeout(timer);
      }
    })();
    return () => {
      active = false;
      ctrl.abort();
      clearTimeout(timer);
    };
  }, [city, tick]);

  const item = reading?.city === city ? reading : city === 'Lagos' ? example : null;
  const data = item?.data;
  const temp = (n: number) => degrees(n, f);
  const selected = data?.hours[hour];
  const message = state === 'failed' ? 'Connection failed. ' : state === 'loading' ? 'Updating… ' : '';
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: navy }}>
      <StatusBar barStyle="light-content" backgroundColor={navy} />
      <ScrollView contentContainerStyle={{ alignItems: 'center' }}>
        <View style={s.wrap}>
          <View style={s.row}>
            <Text style={s.logo}>
              Skyline <Text style={{ color: gold }}>NG</Text>
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={f ? 'Switch to Celsius' : 'Switch to Fahrenheit'}
              onPress={() => unit(!f)}
              style={s.control}
            >
              <Text style={s.strong}>{f ? '°F' : '°C'} ⇄</Text>
            </Pressable>
          </View>
          <View style={s.choices}>
            {cityList.map((name) => (
              <Pressable
                key={name}
                accessibilityRole="button"
                accessibilityState={{ selected: city === name }}
                onPress={() => {
                  if (name !== city) {
                    status('loading');
                    select(name);
                  }
                }}
                style={[s.chip, city === name && { backgroundColor: ivory }]}
              >
                <Text style={[s.strong, { color: name === city ? navy : soft, fontSize: 14 }]}>
                  {name}
                </Text>
              </Pressable>
            ))}
          </View>
          <View style={s.row}>
            <Text
              accessibilityLiveRegion="polite"
              style={[s.note, { flex: 1, color: item?.source === 'Online' ? soft : gold }]}
            >
              {message}
              {item
                ? (item.source === 'Example' ? 'Lagos example · ' : item.source + ' · ') +
                  item.data.time.replace('T', ' ') +
                  ' WAT'
                : ''}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => refresh((t) => t + 1)}
              style={s.control}
            >
              <Text style={s.strong}>{state === 'failed' ? 'Retry' : 'Refresh'}</Text>
            </Pressable>
          </View>
          {data && selected ? (
            <View>
              <View style={[s.hero, { backgroundColor: data.day ? '#a74b4a' : '#283263' }]}>
                <Horizon day={data.day} />
                <Text style={s.city}>{city}</Text>
                <Text style={s.temp}>{temp(data.temp)}</Text>
                <Text style={s.condition}>{weather(data.code, data.day)}</Text>
              </View>
              <View style={[s.row, s.metrics]}>
                {[
                  ['Feels like', temp(data.feels)],
                  ['Humidity', data.humidity + '%'],
                  ['Wind', data.wind + ' km/h'],
                ].map(([label, value]) => (
                  <View key={label}>
                    <Text style={s.note}>{label}</Text>
                    <Text style={s.metric}>{value}</Text>
                  </View>
                ))}
              </View>
              <Text style={s.heading}>Rain chance</Text>
              <Text style={s.note}>
                {selected.time.slice(5, 10)} at {selected.time.slice(11)} WAT · {selected.rain}% rain ·{' '}
                {temp(selected.temp)}
              </Text>
              <View style={s.chart}>
                {data.hours.map((h, i) => (
                  <Pressable
                    key={h.time}
                    accessibilityRole="button"
                    accessibilityState={{ selected: hour === i }}
                    accessibilityLabel={h.time.slice(11) + ' WAT, ' + h.rain + '% rain, ' + temp(h.temp)}
                    onPress={() => setHour(i)}
                    style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}
                  >
                    <View style={s.track}>
                      <View
                        style={{
                          backgroundColor: i === hour ? gold : '#88c9f7',
                          borderRadius: 6,
                          height: `${Math.max(2, Math.min(100, h.rain))}%`,
                        }}
                      />
                    </View>
                    <Text style={{ fontSize: 11, color: i === hour ? gold : soft, marginTop: 6 }}>
                      {h.time.slice(11, 13)}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Text style={s.heading}>Five-day forecast</Text>
              {data.days.map((day) => (
                <View key={day.date} style={[s.row, s.day]}>
                  <Text style={[s.strong, { width: 42 }]}>{weekday(day.date)}</Text>
                  <Text style={[s.note, { flex: 1 }]}>{weather(day.code)}</Text>
                  <Text style={{ color: '#88c9f7', width: 42, textAlign: 'right' }}>{day.rain}%</Text>
                  <Text style={s.strong}>
                    {temp(day.high)} <Text style={s.note}>/ {temp(day.low)}</Text>
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={s.heading}>
              {state === 'failed'
                ? 'No saved forecast for ' + city + '. Please retry.'
                : 'Loading ' + city + '…'}
            </Text>
          )}
          <Text style={[s.note, { marginTop: 18 }]}>
            Local time in Nigeria · Rain probability · High / low
          </Text>
          <Text
            accessibilityRole="link"
            style={[s.note, { textDecorationLine: 'underline', paddingVertical: 14 }]}
            onPress={() => Linking.openURL('https://open-meteo.com/')}
          >
            Weather data by Open-Meteo
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
export default function App() {
  return (
    <SafeAreaProvider>
      <Dashboard />
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  wrap: { width: '100%', maxWidth: 620, padding: 18, paddingBottom: 36 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 9 },
  logo: { fontWeight: '800', letterSpacing: -1.4, fontSize: 30, color: ivory },
  control: {
    paddingHorizontal: 12,
    justifyContent: 'center',
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: panel,
  },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginVertical: 15 },
  chip: {
    paddingHorizontal: 13,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#40516b',
  },
  hero: {
    marginTop: 14,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
    padding: 20,
    minHeight: 208,
    justifyContent: 'center',
  },
  city: { color: ivory, fontSize: 24, fontWeight: '600', letterSpacing: -0.5 },
  temp: { color: ivory, fontSize: 76, lineHeight: 88, letterSpacing: -5, fontWeight: '600' },
  condition: {
    color: ivory,
    fontSize: 16,
    fontWeight: '600',
    alignSelf: 'flex-start',
    backgroundColor: '#10182766',
    borderRadius: 8,
    padding: 6,
  },
  strong: { fontWeight: '600', fontSize: 15, color: ivory },
  note: { fontSize: 13, lineHeight: 19, color: soft },
  metrics: {
    padding: 16,
    backgroundColor: panel,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  metric: { color: ivory, fontSize: 17, fontWeight: '600', marginTop: 3 },
  heading: {
    fontSize: 21,
    fontWeight: '700',
    color: ivory,
    marginTop: 24,
    marginBottom: 6,
    letterSpacing: -0.6,
  },
  chart: {
    flexDirection: 'row',
    backgroundColor: panel,
    paddingVertical: 15,
    paddingHorizontal: 6,
    borderRadius: 18,
    marginTop: 10,
  },
  track: {
    height: 74,
    width: '58%',
    backgroundColor: '#30425b',
    borderRadius: 6,
    justifyContent: 'flex-end',
  },
  day: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#30425b' },
});

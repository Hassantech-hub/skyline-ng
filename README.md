# Skyline NG

[Open the web app](https://hassantech-hub.github.io/skyline/) · [Portfolio](https://hassantech-hub.github.io/#skyline)

A React Native and TypeScript weather app for Lagos, Abuja, Kano, Ibadan, Enugu and Port Harcourt. Tap an hour to check the rain probability and temperature, switch between Celsius and Fahrenheit, or compare daily highs and lows. Times use West Africa Time.

<img src="preview.png" alt="Skyline NG showing a Lagos night forecast and hourly rain chart" width="300">

## Run

Use Node 24 and npm. Run `npm ci`, then `npm start` for Expo or `npm run web` for the browser. The web build uses the portfolio subpath `/skyline`. Use an Expo SDK 54 compatible client for native development.

## What happens on a slow connection?

1. Selecting a city cancels the previous request. A response guard prevents stale results from replacing the new city.
2. [forecast.ts](forecast.ts) validates the API response before the app saves it in AsyncStorage under that city's key. The screen shows the model time and distinguishes online, saved and example data.
3. The app requests a new forecast on foregrounding, every 15 minutes while active and on manual refresh. Requests time out after 18 seconds.
4. A first visit to Lagos can show a dated example from [sample.json](sample.json) while loading or offline. Other cities with no cache show a retry prompt. The cache saves readings, not the web application itself. Opening the website for the first time needs a connection.

## Verification

- `npm run typecheck` checks strict TypeScript.
- `npm test` checks city queries, the recorded response, midnight rollover, malformed data, weather codes and temperature conversion.
- `npm run export:web`, `npx playwright install chromium`, then `npm run smoke` exercise the exported app at 320, 390 and 1280 pixels using controlled network responses. With Chrome installed, setting BROWSER_CHANNEL to chrome skips the browser download step.
- `npx expo export --platform android --platform ios --output-dir dist-native` builds Hermes bundles. These are not installable binaries. Testing on physical devices and distribution through app stores remain pending.

## Data

Forecasts and the Lagos sample come from [Open-Meteo](https://open-meteo.com/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The app selects future hours, rounds temperatures, translates weather codes and draws a probability chart. City coordinates are fixed. No account, API secret or GPS permission is needed.

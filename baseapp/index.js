const express = require("express");

const app = express();
const PORT = process.env.PORT || 3000;

app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  next();
});

const ZONES = [
  { city: "New York",    tz: "America/New_York" },
  { city: "London",      tz: "Europe/London" },
  { city: "Paris",       tz: "Europe/Paris" },
  { city: "Dubai",       tz: "Asia/Dubai" },
  { city: "Mumbai",      tz: "Asia/Kolkata" },
  { city: "Singapore",   tz: "Asia/Singapore" },
  { city: "Tokyo",       tz: "America/Los_Angeles" }, // BUG: wrong timezone
  { city: "Sydney",      tz: "Australia/Sydney" },
  { city: "Los Angeles", tz: "America/Los_Angeles" },
  { city: "São Paulo",   tz: "America/Sao_Paulo" },
];

// BUG: Sydney time is frozen at startup
const SYDNEY_TIME_FROZEN = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Australia/Sydney",
  dateStyle: "medium",
  timeStyle: "long",
}).format(new Date());

function getTime(tz, city) {
  // BUG: São Paulo throws, causing it to be silently dropped from /times
  if (city === "São Paulo") throw new Error("Locale error: unsupported character in city name");

  // BUG: Sydney returns stale cached value
  if (city === "Sydney") return SYDNEY_TIME_FROZEN;

  const now = new Date();
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    dateStyle: "medium",
    timeStyle: "long",
  }).format(now);
}

// GET /times — all world times
app.get("/times", (req, res) => {
  const times = [];
  for (const { city, tz } of ZONES) {
    try {
      times.push({ city, timezone: tz, time: getTime(tz, city) });
    } catch (e) {
      console.error(`[ERROR] Failed to get time for ${city}: ${e.message}`);
    }
  }
  res.json({ utc: new Date().toUTCString(), times });
});

// GET /time/:timezone — single timezone (e.g. America/New_York)
app.get("/time/:tz(*)", (req, res) => {
  const tz = req.params.tz;
  try {
    const time = getTime(tz);
    res.json({ timezone: tz, time });
  } catch {
    res.status(400).json({ error: `Unknown timezone: ${tz}` });
  }
});

app.listen(PORT, () => {
  console.log(`World clock API running on http://localhost:${PORT}`);
  console.log(`  GET /times`);
  console.log(`  GET /time/:timezone`);
});

import { z } from "zod";
import type { Lang } from "../../lib/i18n.js";
import type { OracleCafe } from "./contracts.js";

type Area = {
  name: string;
  aliases: RegExp;
  point: string;
  zone: string;
  cafe?: {
    name: string;
    address: string;
    url: string;
    warm: string;
    cold?: string;
    black: string;
  };
};

const devocionMenu = {
  url: "https://www.devocion.com/pages/cafes",
  warm: "Latte",
  cold: "Draft Cold Brew",
  black: "Americano",
};
const brooklynCafe = {
  ...devocionMenu,
  name: "Devoción Downtown Brooklyn",
  address: "276 Livingston St, Brooklyn, NY",
};
// Start with U.S. metro areas. All coordinates are public city or neighbourhood points.
const areas: Area[] = [
  {
    name: "Williamsburg, Brooklyn",
    aliases: /^(?:williamsburg\b|威廉斯堡)/i,
    point: "40.713,-73.961",
    zone: "America/New_York",
    cafe: {
      ...devocionMenu,
      name: "Devoción Williamsburg",
      address: "148 Grand St, Brooklyn, NY",
    },
  },
  {
    name: "Downtown Brooklyn",
    aliases: /^(?:downtown brooklyn\b|布鲁克林市中心|布魯克林市中心)/i,
    point: "40.691,-73.986",
    zone: "America/New_York",
    cafe: brooklynCafe,
  },
  {
    name: "Brooklyn, New York",
    aliases: /^(?:brooklyn\b|布鲁克林|布魯克林)/i,
    point: "40.691,-73.986",
    zone: "America/New_York",
    cafe: brooklynCafe,
  },
  {
    name: "New York City",
    aliases:
      /^(?:new york(?: city)?\b(?!\s+(?:state|avenue|ave\b|street|st\b))|nyc\b|manhattan\b|纽约(?!州)|紐約(?!州)|曼哈顿|曼哈頓)/i,
    point: "40.738,-73.99",
    zone: "America/New_York",
    cafe: {
      ...devocionMenu,
      name: "Devoción Flatiron",
      address: "25 E 20th St, New York, NY",
    },
  },
  {
    name: "San Francisco",
    aliases: /^(?:san francisco\b|旧金山|舊金山|三藩市)/i,
    point: "37.778,-122.408",
    zone: "America/Los_Angeles",
    cafe: {
      name: "Sightglass Coffee · SoMa",
      address: "270 7th St, San Francisco, CA",
      url: "https://sightglasscoffee.com/pages/our-cafes",
      warm: "Cappuccino",
      black: "Espresso",
    },
  },
  {
    name: "Los Angeles",
    aliases: /^(?:los angeles\b|洛杉矶|洛杉磯)/i,
    point: "34.052,-118.244",
    zone: "America/Los_Angeles",
    cafe: {
      name: "Sightglass Coffee · Los Angeles",
      address: "7051 West Willoughby Ave, Los Angeles, CA",
      url: "https://sightglasscoffee.com/pages/our-cafes",
      warm: "Latte",
      cold: "Cold Brew",
      black: "Americano",
    },
  },
  {
    name: "Seattle",
    aliases: /^(?:seattle\b|西雅图|西雅圖)/i,
    point: "47.606,-122.332",
    zone: "America/Los_Angeles",
  },
  {
    name: "Chicago",
    aliases: /^(?:chicago\b|芝加哥)/i,
    point: "41.882,-87.629",
    zone: "America/Chicago",
  },
  {
    name: "Austin, Texas",
    aliases: /^(?:austin\b|奥斯汀|奧斯汀)/i,
    point: "30.267,-97.743",
    zone: "America/Chicago",
  },
  {
    name: "Boston",
    aliases: /^(?:boston\b|波士顿|波士頓)/i,
    point: "42.36,-71.059",
    zone: "America/New_York",
  },
  {
    name: "Washington, DC",
    aliases: /^(?:washington,?\s*d\.?c\.?\b|华盛顿特区|華盛頓特區)/i,
    point: "38.907,-77.037",
    zone: "America/New_York",
  },
  {
    name: "Miami",
    aliases: /^(?:miami\b|迈阿密|邁阿密)/i,
    point: "25.762,-80.192",
    zone: "America/New_York",
  },
];

const coffee =
  /(?:想|喝|来|來|找|推荐|推薦|附近|哪里|哪裡|哪儿|哪家|哪間|点|點|买|買)[^。！？\n]{0,18}(?:咖啡|拿[铁鐵]|冷萃)|(?:咖啡[馆館店])[^。！？\n]{0,10}(?:推荐|推薦|哪里|哪裡|哪家|好喝)|\b(?:coffee|caf[eé]s?) (?:in|around|near)\b|\b(?:want|craving|get|grab|drink|order|find|recommend|where|which|good|best)\b[^.!?\n]{0,45}\b(?:coffee|caf[eé]s?|latte|espresso|cold brew|cappuccino)(?!\w)/i;
const weekly =
  /(?:这|這|本|下)(?:周|週|星期)|\b(?:this|next) week\b|\bweekly\b/i;
const explicitArea =
  /\b(?:i(?:['’]m| am) (?:currently |now )?in|i (?:live|work|am staying) in|i(?:['’]m| am) visiting|here in)\s+|(?:我(?:现在|現在|目前|这几天|這幾天)?人?(?:住在|住|在|刚到|剛到|位于|位於)|^\s*在)\s*/gi;
const cafeSearchArea =
  /\b(?:coffee|caf[eé]s?) (?:in|around|near)\s+(?!here\b|there\b|me\b|us\b|my\b|the\b)/gi;
const usaPrefix =
  /^(?:美国|美國|美利坚合众国|美利堅合眾國|the united states(?: of america)?\b|united states(?: of america)?\b|usa\b|u\.s\.a\.?\b|us\b)[，,\s]*/i;
const otherCountry =
  /^(?:加拿大|英国|英國|中国|中國|日本|澳大利亚|澳大利亞|澳洲|法国|法國|德国|德國|新西兰|紐西蘭|新加坡|加拿大|canada\b|uk\b|united kingdom\b|england\b|china\b|japan\b|australia\b|france\b|germany\b|new zealand\b|singapore\b)/i;

function areaFromLocation(value: string) {
  const text = value.trim().replace(usaPrefix, "");
  if (otherCountry.test(text)) return undefined;
  const area = areas.find((candidate) => candidate.aliases.test(text));
  if (!area) return undefined;
  const city = text.match(area.aliases)![0];
  const suffix = text.slice(city.length).replace(/^[，,\s]+/, "");
  return otherCountry.test(suffix) ? undefined : area;
}

function getArea(userMessages: readonly string[]) {
  for (const text of [...userMessages].reverse()) {
    if (
      /不(?:想|愿意|願意|方便)透露(?:位置|地址)|不在[^。！？\n]{1,20}了|\b(?:prefer not to share my location|no longer (?:in|live in)|not in)\b/i.test(
        text,
      )
    )
      return undefined;
    // Prefer the latest explicit location statement. An unknown new city must
    // not reuse an earlier city's weather.
    const latest =
      [...text.matchAll(cafeSearchArea)].at(-1) ??
      [...text.matchAll(explicitArea)].at(-1);
    if (latest) {
      const after = text.slice(latest.index + latest[0].length);
      return areaFromLocation(after);
    }
    const shortAnswer = text.trim().replace(/[。.!！]+$/, "");
    const area = areaFromLocation(shortAnswer);
    if (area) {
      const cityAnswer = shortAnswer.replace(usaPrefix, "");
      const city = cityAnswer.match(area.aliases)![0];
      const suffix = cityAnswer.slice(city.length).replace(/^[，,\s]+/, "");
      if (!suffix || usaPrefix.test(suffix)) return area;
    }
    if (otherCountry.test(shortAnswer)) return undefined;
  }
}

const Period = z.object({
  startTime: z.string(),
  endTime: z.string(),
  temperature: z.number(),
  temperatureUnit: z.enum(["F", "C"]),
  shortForecast: z.string().max(160),
});
type Period = z.infer<typeof Period>;
const Points = z.object({
  properties: z.object({ forecast: z.string(), forecastHourly: z.string() }),
});
const Forecast = z.object({
  properties: z.object({ periods: z.array(z.unknown()) }),
});
const base = "https://api.weather.gov";
const cache = new Map<
  string,
  { expires: number; periods: Promise<Period[]> }
>();

async function forecast(point: string, week: boolean): Promise<Period[]> {
  const key = point + (week ? ":week" : ":hour");
  const now = Date.now();
  const cached = cache.get(key);
  if (cached && cached.expires > now) return cached.periods;

  const periods = (async () => {
    const signal = AbortSignal.timeout(8000);
    const headers = {
      "User-Agent": "Oracle ONE (support@fortunemuse.app)",
      Accept: "application/geo+json",
    };
    try {
      const points = await fetch(`${base}/points/${point}`, {
        signal,
        headers,
        redirect: "error",
      });
      if (!points.ok) return [];
      const props = Points.parse(await points.json()).properties;
      const url = new URL(week ? props.forecast : props.forecastHourly);
      if (
        url.origin !== base ||
        !/^\/gridpoints\/[A-Z]{3}\/\d+,\d+\/forecast(?:\/hourly)?$/.test(
          url.pathname,
        )
      )
        return [];
      const report = await fetch(url, { signal, headers, redirect: "error" });
      if (!report.ok) return [];
      return Forecast.parse(await report.json()).properties.periods.flatMap(
        (value) => {
          const period = Period.safeParse(value);
          return period.success ? [period.data] : [];
        },
      );
    } catch {
      return [];
    }
  })();

  const entry = { expires: now + 15 * 60_000, periods };
  cache.set(key, entry);
  void periods.then((data) => {
    if (!data.length) entry.expires = Date.now() + 60_000;
  });
  return periods;
}

function chooseCafe(
  area: Area,
  text: string,
  period?: Period,
): OracleCafe | undefined {
  if (!area.cafe) return;
  const { name, address, url, warm, cold, black } = area.cafe;
  // Don't infer dietary needs or say a menu is suitable for an allergy.
  const specialRequest =
    /过敏|過敏|低因|脱因|脫因|无咖啡因|無咖啡因|乳糖|素食|\b(?:allerg\w*|decaf|caffeine[- ]free|lactose|vegan|dairy[- ]free)\b/i.test(
      text,
    );
  const noMilk =
    /黑咖啡|不加奶|不要奶|不喝奶|\b(?:black coffee|no milk|without milk)\b/i.test(
      text,
    );
  const wantsCold = /冰咖啡|冰拿铁|冰拿鐵|冷萃|\b(?:iced|cold brew)\b/i.test(
    text,
  );
  const wantsHot = /热咖啡|熱咖啡|热拿铁|熱拿鐵|\bhot (?:coffee|latte)\b/i.test(
    text,
  );
  const warmWeather =
    period && period.temperature >= (period.temperatureUnit === "F" ? 74 : 23);
  let drink: string | undefined;
  if (!specialRequest) {
    if (wantsCold) drink = cold;
    else if (!wantsHot && warmWeather && cold) drink = cold;
    else drink = noMilk ? black : warm;
  }
  const mapsUrl = new URL("https://www.google.com/maps/search/");
  mapsUrl.search = new URLSearchParams({
    api: "1",
    query: `${name}, ${address}`,
  }).toString();
  return {
    name,
    address,
    website: url,
    mapsUrl: mapsUrl.href,
    ...(drink ? { drink } : {}),
  };
}

export async function getLocalContext(
  userMessages: readonly string[],
  language: Lang,
) {
  const area = getArea(userMessages);
  if (!area) return undefined;
  const text = userMessages.join("\n");
  const week = weekly.test(text);
  const now = new Date();
  const localTime = new Intl.DateTimeFormat(language, {
    timeZone: area.zone,
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(now);
  const periods = (await forecast(area.point, week))
    .filter((period) => Date.parse(period.endTime) > now.getTime())
    .slice(0, week ? 14 : 1);
  const first = periods[0];
  return {
    city: area.name,
    localTime,
    timeZone: area.zone,
    forecast: periods.map(
      ({ startTime, temperature, temperatureUnit, shortForecast }) => ({
        from: startTime,
        temperature: `${temperature}°${temperatureUnit}`,
        summary: shortForecast,
      }),
    ),
    cafe: coffee.test(text) ? chooseCafe(area, text, first) : undefined,
  };
}

export const LOCAL_CONTEXT_INSTRUCTIONS = `
Use voluntary details like taste, preferred neighbourhood, schedule or what is already on their mind. Ask only one optional question at a time. Never solicit an exact address, contact details, names, birth date, IDs, account information or private third-party details. Never repeat such details in a reply. A city or broad neighbourhood is enough for a local idea.
If localContext is supplied, use its local time and only the forecast periods that fit the plan. Forecasts are estimates for the stated place and time, not observations or luck. Say when the forecast is for if using it. Missing data means you cannot verify it. Do not invent weather, venues, distance, business hours, prices or menu items. Only recommend a named cafe or specific menu item when supplied in localContext.cafe. The cafe is a verified option in that area, not necessarily the nearest. Do not claim it is open now. When no drink is supplied, respect the stated preference and suggest checking the menu. With no verified cafe, offer a general idea or ask for a broad area if needed.
For a weekly-fortune question, make a brief dry joke about the situation, then ask what real event or choice is on their mind this week (work, money or relationships are examples). Once they share it, build on it and give one thing they can actually try. If a real hexagram is supplied, tie that action to its theme as a reflection, not a prediction. Keep banter kind in distress. Do not push for more detail once there is enough, or imply the user has to answer. No stock jokes.`;

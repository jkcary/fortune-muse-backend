import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const point = "https://api.weather.gov/points/40.738,-73.99";
const forecast = "https://api.weather.gov/gridpoints/OKX/34,43/forecast";
const periods = [
  {
    startTime: "2026-11-17T09:00:00-05:00",
    endTime: "2026-11-17T10:00:00-05:00",
    temperature: 53,
    temperatureUnit: "F",
    shortForecast: "Sunny",
  },
  {
    startTime: "2026-11-17T10:00:00-05:00",
    endTime: "2026-11-17T11:00:00-05:00",
    temperature: 80,
    temperatureUnit: "F",
    shortForecast: "Sunny",
  },
];

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-17T15:30:00Z"));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function weatherFetch() {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({
        properties: { forecast, forecastHourly: forecast + "/hourly" },
      }),
    )
    .mockResolvedValueOnce(Response.json({ properties: { periods } }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

describe("Selene’s local context", () => {
  it("looks up only public city coordinates and pairs fresh weather with a verified drink", async () => {
    const fetch = weatherFetch();
    const { getLocalContext } =
      await import("../src/modules/oracle/localContext.js");
    const local = await getLocalContext(
      [
        "I live in New York City on 999 Private Street. Any good coffee near here?",
      ],
      "en-US",
    );
    expect(fetch.mock.calls.map(([url]) => String(url))).toEqual([
      point,
      forecast + "/hourly",
    ]);
    expect(local?.localTime).toContain("10:30");
    expect(local?.forecast.map((p) => p.temperature)).toEqual(["80°F"]);
    expect(local?.cafe).toMatchObject({
      name: "Devoción Flatiron",
      drink: "Draft Cold Brew",
    });
    expect(JSON.stringify(local)).not.toContain("Private Street");
    const hot = await getLocalContext(["我在纽约，想喝杯热咖啡。"], "zh-Hans");
    expect(hot?.cafe?.drink).toBe("Latte");
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("does not reuse a city after a correction, or pick a city from a different person’s story", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const { getLocalContext } =
      await import("../src/modules/oracle/localContext.js");
    for (const messages of [
      ["My sister is in New York. How is my week looking?"],
      ["我在纽约", "我现在在东京，想喝咖啡。"],
      [
        "I live in NYC.",
        "I’d prefer not to share my location. This week’s fortune?",
      ],
    ]) {
      await expect(getLocalContext(messages, "en-US")).resolves.toBeUndefined();
    }
    expect(fetch).not.toHaveBeenCalled();
  });

  it("keeps a verified cafe available during weather outages and respects special orders", async () => {
    const fetch = vi.fn().mockRejectedValue(new Error("Unavailable"));
    vi.stubGlobal("fetch", fetch);
    const { getLocalContext } =
      await import("../src/modules/oracle/localContext.js");
    const local = await getLocalContext(
      ["我在纽约，想喝无咖啡因咖啡。"],
      "zh-Hans",
    );
    expect(local?.forecast).toEqual([]);
    expect(local?.cafe?.address).toMatch(/25 E 20th St/);
    expect(local?.cafe?.drink).toBeUndefined();
  });

  it("uses city and country replies for the original question and rejects a conflicting country", async () => {
    weatherFetch();
    const { getLocalContext } =
      await import("../src/modules/oracle/localContext.js");
    for (const location of [
      "美国纽约",
      "我在美国，纽约",
      "New York, USA",
      "I am in the United States, New York",
    ]) {
      const local = await getLocalContext(
        ["想喝杯咖啡，推荐一下？", location],
        "zh-Hans",
      );
      expect(local?.city).toBe("New York City");
      expect(local?.cafe?.name).toBe("Devoción Flatiron");
    }
    for (const location of [
      "我在加拿大，纽约",
      "I am in New York, Canada",
      "加拿大多伦多",
    ]) {
      await expect(
        getLocalContext(["我在纽约", location], "zh-Hans"),
      ).resolves.toBeUndefined();
    }
  });
});

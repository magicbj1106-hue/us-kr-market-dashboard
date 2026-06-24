export const dynamic = "force-dynamic";
export const revalidate = 0;

const BASE = "https://query1.finance.yahoo.com/v8/finance/chart/";

// range -> interval 매핑 (야후가 허용하는 조합)
const RANGE_INTERVAL = {
  "1d": "5m",
  "5d": "30m",
  "1mo": "1d",
  "6mo": "1d",
  "1y": "1wk",
};

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const symbol = searchParams.get("symbol");
  const range = searchParams.get("range") || "1d";
  const interval = RANGE_INTERVAL[range] || "5m";

  if (!symbol) {
    return Response.json({ ok: false, error: "symbol required" }, { status: 400 });
  }

  const url =
    BASE +
    encodeURIComponent(symbol) +
    `?range=${range}&interval=${interval}&includePrePost=false`;

  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        Accept: "application/json",
      },
      cache: "no-store",
    });
    if (!res.ok) throw new Error("HTTP " + res.status);

    const json = await res.json();
    const result = json?.chart?.result?.[0];
    const timestamps = result?.timestamp || [];
    const closes = result?.indicators?.quote?.[0]?.close || [];

    // null 값(휴장 구간 등)은 제거하고 (시각, 종가) 쌍만 추린다.
    const points = [];
    for (let i = 0; i < timestamps.length; i++) {
      const c = closes[i];
      if (typeof c === "number" && !Number.isNaN(c)) {
        points.push({ t: timestamps[i], c });
      }
    }

    if (points.length === 0) throw new Error("no data points");

    return Response.json(
      {
        ok: true,
        symbol,
        range,
        prevClose: result?.meta?.chartPreviousClose ?? null,
        points,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    return Response.json(
      { ok: false, symbol, error: String(e?.message || e) },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
}

import { SYMBOLS } from "../../symbols";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// 야후 파이낸스 차트 엔드포인트(무료·무키)를 서버에서 호출해 CORS를 우회한다.
const BASE = "https://query1.finance.yahoo.com/v8/finance/chart/";

const YH_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
  Accept: "application/json",
};

// 종가 배열을 최대 N개로 균등 다운샘플한다.
function buildSpark(closes, max = 24) {
  const clean = (closes || []).filter(
    (c) => typeof c === "number" && !Number.isNaN(c)
  );
  if (clean.length <= max) return clean;
  const step = (clean.length - 1) / (max - 1);
  const out = [];
  for (let i = 0; i < max; i++) out.push(clean[Math.round(i * step)]);
  return out;
}

// 개장 직후 등 당일 분봉이 부족할 때 쓰는 대체 추이(최근 5일치).
async function fetchFallbackSpark(symbol) {
  try {
    const url =
      BASE + encodeURIComponent(symbol) + "?range=5d&interval=60m";
    const res = await fetch(url, { headers: YH_HEADERS, cache: "no-store" });
    if (!res.ok) return [];
    const json = await res.json();
    const closes = json?.chart?.result?.[0]?.indicators?.quote?.[0]?.close;
    return buildSpark(closes);
  } catch {
    return [];
  }
}

async function fetchOne(item) {
  const url =
    BASE +
    encodeURIComponent(item.symbol) +
    "?range=1d&interval=5m&includePrePost=false";
  try {
    const res = await fetch(url, { headers: YH_HEADERS, cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);

    const json = await res.json();
    const result = json?.chart?.result?.[0];
    const meta = result?.meta;
    if (!meta) throw new Error("no meta");

    const price =
      typeof meta.regularMarketPrice === "number"
        ? meta.regularMarketPrice
        : null;
    const prevClose =
      typeof meta.chartPreviousClose === "number"
        ? meta.chartPreviousClose
        : typeof meta.previousClose === "number"
        ? meta.previousClose
        : null;

    if (price === null || prevClose === null) throw new Error("no price");

    const change = price - prevClose;
    const changePercent = prevClose !== 0 ? (change / prevClose) * 100 : 0;
    let spark = buildSpark(result?.indicators?.quote?.[0]?.close);
    // 당일 분봉이 너무 적으면(개장 직후/휴장) 최근 5일치로 대체.
    if (spark.length < 5) spark = await fetchFallbackSpark(item.symbol);

    return {
      symbol: item.symbol,
      name: item.name,
      market: item.market,
      category: item.category,
      ok: true,
      price,
      prevClose,
      change,
      changePercent,
      currency: meta.currency || null,
      spark,
    };
  } catch (e) {
    return {
      symbol: item.symbol,
      name: item.name,
      market: item.market,
      category: item.category,
      ok: false,
      error: String(e?.message || e),
    };
  }
}

export async function GET() {
  const quotes = await Promise.all(SYMBOLS.map(fetchOne));
  return Response.json(
    { asOf: new Date().toISOString(), quotes },
    { headers: { "Cache-Control": "no-store" } }
  );
}

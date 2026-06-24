export const dynamic = "force-dynamic";
export const revalidate = 0;

// 구글 뉴스 RSS(무료·무키)를 서버에서 호출해 CORS를 우회한다.
// 미장/국장 모두 한국어 헤드라인으로 가져온다.
const FEEDS = {
  us:
    "https://news.google.com/rss/search?q=" +
    encodeURIComponent("미국 증시 OR 뉴욕증시") +
    "&hl=ko-KR&gl=KR&ceid=KR:ko",
  kr:
    "https://news.google.com/rss/search?q=" +
    encodeURIComponent("코스피 OR 코스닥 증시") +
    "&hl=ko-KR&gl=KR&ceid=KR:ko",
};

function decodeEntities(s) {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#34;/g, '"')
    .replace(/&amp;/g, "&")
    .trim();
}

function pick(block, tag) {
  const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
  return m ? decodeEntities(m[1]) : "";
}

function parseFeed(xml, limit = 6) {
  const items = [];
  const matches = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
  for (const block of matches) {
    let title = pick(block, "title");
    const source = pick(block, "source");
    const link = pick(block, "link");
    const pubDate = pick(block, "pubDate");
    // 구글 뉴스 제목은 보통 "헤드라인 - 매체"라서 뒤의 매체명을 제거.
    if (source && title.endsWith(" - " + source)) {
      title = title.slice(0, -(source.length + 3)).trim();
    }
    if (title) items.push({ title, source, link, pubDate });
    if (items.length >= limit) break;
  }
  return items;
}

async function fetchFeed(url) {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        Accept: "application/rss+xml, application/xml, text/xml",
      },
      cache: "no-store",
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const xml = await res.text();
    return { ok: true, items: parseFeed(xml) };
  } catch (e) {
    return { ok: false, items: [], error: String(e?.message || e) };
  }
}

export async function GET() {
  const [us, kr] = await Promise.all([fetchFeed(FEEDS.us), fetchFeed(FEEDS.kr)]);
  return Response.json(
    { asOf: new Date().toISOString(), us, kr },
    { headers: { "Cache-Control": "no-store" } }
  );
}

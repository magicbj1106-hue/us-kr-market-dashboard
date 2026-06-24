"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const REFRESH_MS = 30000;

const RANGES = [
  { key: "1d", label: "1일" },
  { key: "5d", label: "5일" },
  { key: "1mo", label: "1개월" },
  { key: "6mo", label: "6개월" },
  { key: "1y", label: "1년" },
];

// 한국 종목은 원화 정수(예: 310,000)라 소수점 없이, 그 외는 2자리로 표기.
function decimals(q) {
  if (q && q.category === "stock" && q.currency === "KRW") return 0;
  return 2;
}

function fmtPrice(v, q) {
  if (typeof v !== "number") return "-";
  const d = decimals(q);
  return v.toLocaleString("ko-KR", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
}

function fmtChange(v, q) {
  const sign = v > 0 ? "+" : "";
  const d = decimals(q);
  return (
    sign +
    v.toLocaleString("ko-KR", {
      minimumFractionDigits: d,
      maximumFractionDigits: d,
    })
  );
}

function dirClass(change) {
  if (change > 0) return "up";
  if (change < 0) return "down";
  return "flat";
}

function dirArrow(change) {
  if (change > 0) return "▲";
  if (change < 0) return "▼";
  return "■";
}

function fmtTime(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  return d.toLocaleTimeString("ko-KR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function fmtAgo(pub) {
  if (!pub) return "";
  const t = new Date(pub).getTime();
  if (Number.isNaN(t)) return "";
  const m = Math.floor((Date.now() - t) / 60000);
  if (m < 1) return "방금";
  if (m < 60) return m + "분 전";
  const h = Math.floor(m / 60);
  if (h < 24) return h + "시간 전";
  return Math.floor(h / 24) + "일 전";
}

/* ===== 주요 뉴스 패널 ===== */
function NewsPanel({ title, feed }) {
  return (
    <div className="news-panel">
      <div className="news-head">{title}</div>
      {!feed || !feed.ok ? (
        <div className="news-empty">데이터 없음</div>
      ) : feed.items.length === 0 ? (
        <div className="news-empty">표시할 뉴스가 없습니다</div>
      ) : (
        <ul className="news-list">
          {feed.items.map((it, i) => (
            <li key={i}>
              <a href={it.link} target="_blank" rel="noopener noreferrer">
                <span className="news-title">{it.title}</span>
                <span className="news-meta">
                  {it.source}
                  {it.source && fmtAgo(it.pubDate) ? " · " : ""}
                  {fmtAgo(it.pubDate)}
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ===== 카드용 미니 스파크라인 ===== */
function MiniSpark({ data, change, width = 200, height = 36 }) {
  if (!data || data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const x = (i) => 1 + (i / (data.length - 1)) * (width - 2);
  const y = (v) => height - 2 - ((v - min) / range) * (height - 4);
  const pts = data
    .map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`)
    .join(" ");
  const color = change > 0 ? "#36d399" : change < 0 ? "#f87272" : "#6f846f";
  return (
    <svg
      className="spark"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth="1.4"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

/* ===== SVG 라인 차트 ===== */
function LineChart({ points, prevClose, width = 660, height = 240 }) {
  if (!points || points.length < 2) {
    return <div className="center-msg">차트 데이터 없음</div>;
  }
  const pad = { top: 16, right: 12, bottom: 22, left: 8 };
  const w = width - pad.left - pad.right;
  const h = height - pad.top - pad.bottom;

  const ys = points.map((p) => p.c);
  let min = Math.min(...ys);
  let max = Math.max(...ys);
  if (typeof prevClose === "number") {
    min = Math.min(min, prevClose);
    max = Math.max(max, prevClose);
  }
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const range = max - min;

  const x = (i) => pad.left + (i / (points.length - 1)) * w;
  const y = (v) => pad.top + (1 - (v - min) / range) * h;

  const first = ys[0];
  const last = ys[ys.length - 1];
  const rising = last >= first;
  const color = rising ? "#36d399" : "#f87272";

  const linePts = points.map((p, i) => `${x(i)},${y(p.c)}`).join(" ");
  const areaPts =
    `${pad.left},${pad.top + h} ` +
    linePts +
    ` ${pad.left + w},${pad.top + h}`;

  const gid = "g" + (rising ? "u" : "d");

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      preserveAspectRatio="none"
      style={{ display: "block" }}
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>

      {typeof prevClose === "number" && (
        <line
          x1={pad.left}
          x2={pad.left + w}
          y1={y(prevClose)}
          y2={y(prevClose)}
          stroke="#6f846f"
          strokeWidth="1"
          strokeDasharray="4 4"
          opacity="0.6"
        />
      )}

      <polygon points={areaPts} fill={`url(#${gid})`} />
      <polyline
        points={linePts}
        fill="none"
        stroke={color}
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx={x(points.length - 1)} cy={y(last)} r="3" fill={color} />
    </svg>
  );
}

/* ===== 차트 모달 ===== */
function ChartModal({ item, onClose }) {
  const [range, setRange] = useState("1d");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setErr(null);
    fetch(`/api/history?symbol=${encodeURIComponent(item.symbol)}&range=${range}`)
      .then((r) => r.json())
      .then((j) => {
        if (!alive) return;
        if (j.ok) setData(j);
        else {
          setData(null);
          setErr(j.error || "불러오기 실패");
        }
      })
      .catch((e) => {
        if (!alive) return;
        setErr(String(e));
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [item.symbol, range]);

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <div className="name" style={{ fontSize: 16 }}>
              {item.name}
            </div>
            <div className="sym">{item.symbol}</div>
          </div>
          <button className="x" onClick={onClose}>
            닫기 ✕
          </button>
        </div>

        <div className="ranges">
          {RANGES.map((r) => (
            <button
              key={r.key}
              className={r.key === range ? "active" : ""}
              onClick={() => setRange(r.key)}
            >
              {r.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="center-msg">차트 불러오는 중…</div>
        ) : err ? (
          <div className="center-msg">데이터 없음 ({err})</div>
        ) : (
          <LineChart points={data.points} prevClose={data.prevClose} />
        )}
      </div>
    </div>
  );
}

/* ===== 카드 ===== */
function QuoteCard({ q, onOpen }) {
  const clickable = q.ok && q.category !== "fx";
  return (
    <div
      className={"card" + (clickable ? " clickable" : "")}
      onClick={clickable ? () => onOpen(q) : undefined}
    >
      <div className="row1">
        <span className="name">{q.name}</span>
        <span className="sym">{q.symbol}</span>
      </div>

      {q.ok ? (
        <>
          <div className="price">{fmtPrice(q.price, q)}</div>
          <div className={"chg " + dirClass(q.change)}>
            {dirArrow(q.change)} {fmtChange(q.change, q)} (
            {q.change > 0 ? "+" : ""}
            {q.changePercent.toFixed(2)}%)
          </div>
          <MiniSpark data={q.spark} change={q.change} />
        </>
      ) : (
        <div className="nodata">데이터 없음</div>
      )}

      {clickable && <span className="hint">클릭 → 차트</span>}
    </div>
  );
}

export default function Page() {
  const [quotes, setQuotes] = useState([]);
  const [asOf, setAsOf] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | ok | error
  const [selected, setSelected] = useState(null);
  const [news, setNews] = useState(null);
  const timer = useRef(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/quotes", { cache: "no-store" });
      const json = await res.json();
      setQuotes(json.quotes || []);
      setAsOf(json.asOf || new Date().toISOString());
      setStatus("ok");
    } catch (e) {
      setStatus("error");
    }
    // 뉴스는 별도로 처리 — 실패해도 시세 화면엔 영향 없음.
    try {
      const nres = await fetch("/api/news", { cache: "no-store" });
      setNews(await nres.json());
    } catch (e) {
      /* 무시: 패널에서 데이터 없음으로 표시 */
    }
  }, []);

  useEffect(() => {
    load();
    timer.current = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer.current);
  }, [load]);

  const sel = (m, c) =>
    quotes.filter((q) => q.market === m && q.category === c);
  const byCat = (c) => quotes.filter((q) => q.category === c);

  return (
    <div className="wrap">
      <div className="topbar">
        <div className="brand">
          US / KR Market<span className="blink">█</span>
        </div>
        <div className="meta">
          <div className="live">
            <span className="dot" />
            실시간 · 30초 자동 갱신
          </div>
          <div>마지막 갱신: {asOf ? fmtTime(asOf) : "—"}</div>
        </div>
      </div>

      {status === "loading" && quotes.length === 0 ? (
        <div className="center-msg">데이터 불러오는 중…</div>
      ) : status === "error" && quotes.length === 0 ? (
        <div className="center-msg">
          데이터를 불러오지 못했습니다. 잠시 후 다시 시도합니다…
        </div>
      ) : (
        <>
          <Section title="미국 · 지수 / US INDEX" items={sel("us", "index")} onOpen={setSelected} />
          <Section title="미국 · 종목 / US STOCKS" items={sel("us", "stock")} onOpen={setSelected} />
          <Section title="한국 · 지수 / KR INDEX" items={sel("kr", "index")} onOpen={setSelected} />
          <Section title="한국 · 종목 / KR STOCKS" items={sel("kr", "stock")} onOpen={setSelected} />
          <Section title="환율 / FX" items={byCat("fx")} onOpen={setSelected} />
        </>
      )}

      {news && (
        <>
          <div className="section-title">금일 주요 뉴스 / NEWS</div>
          <div className="news-grid">
            <NewsPanel title="미국 증시 · US" feed={news.us} />
            <NewsPanel title="한국 증시 · KR" feed={news.kr} />
          </div>
        </>
      )}

      <div className="footer-note">
        시세: Yahoo Finance · 뉴스: Google News (둘 다 무료·키 불필요) · 서버에서
        30초마다 실시간 호출.
        <br />
        값을 못 가져온 항목은 “데이터 없음”으로 표시됩니다. 투자 참고용이며 실제
        체결가와 다를 수 있습니다.
      </div>

      {selected && (
        <ChartModal item={selected} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}

function Section({ title, items, onOpen }) {
  if (!items || items.length === 0) return null;
  return (
    <>
      <div className="section-title">{title}</div>
      <div className="grid">
        {items.map((q) => (
          <QuoteCard key={q.symbol} q={q} onOpen={onOpen} />
        ))}
      </div>
    </>
  );
}

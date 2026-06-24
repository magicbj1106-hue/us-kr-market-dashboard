// 화면에 보여줄 항목 정의 (무료·무키 야후 파이낸스 심볼 기준)
// market: us(미국) | kr(한국) | fx(환율)
// category: index(지수) | stock(종목) | fx(환율)
export const SYMBOLS = [
  // ===== 미국 지수 =====
  { symbol: "^GSPC", name: "S&P 500", market: "us", category: "index" },
  { symbol: "^IXIC", name: "나스닥 종합", market: "us", category: "index" },
  { symbol: "^DJI", name: "다우존스", market: "us", category: "index" },

  // ===== 미국 종목 =====
  { symbol: "AAPL", name: "애플", market: "us", category: "stock" },
  { symbol: "MSFT", name: "마이크로소프트", market: "us", category: "stock" },
  { symbol: "NVDA", name: "엔비디아", market: "us", category: "stock" },
  { symbol: "AMZN", name: "아마존", market: "us", category: "stock" },
  { symbol: "GOOGL", name: "알파벳(구글)", market: "us", category: "stock" },
  { symbol: "META", name: "메타", market: "us", category: "stock" },
  { symbol: "TSLA", name: "테슬라", market: "us", category: "stock" },
  { symbol: "AVGO", name: "브로드컴", market: "us", category: "stock" },

  // ===== 한국 지수 =====
  { symbol: "^KS11", name: "코스피", market: "kr", category: "index" },
  { symbol: "^KQ11", name: "코스닥", market: "kr", category: "index" },

  // ===== 한국 종목 =====
  { symbol: "005930.KS", name: "삼성전자", market: "kr", category: "stock" },
  { symbol: "000660.KS", name: "SK하이닉스", market: "kr", category: "stock" },
  { symbol: "035420.KS", name: "네이버", market: "kr", category: "stock" },
  { symbol: "035720.KS", name: "카카오", market: "kr", category: "stock" },
  { symbol: "005380.KS", name: "현대차", market: "kr", category: "stock" },
  { symbol: "373220.KS", name: "LG에너지솔루션", market: "kr", category: "stock" },
  { symbol: "207940.KS", name: "삼성바이오로직스", market: "kr", category: "stock" },
  { symbol: "005490.KS", name: "POSCO홀딩스", market: "kr", category: "stock" },
  { symbol: "402340.KS", name: "SK스퀘어", market: "kr", category: "stock" },

  // ===== 환율 =====
  { symbol: "KRW=X", name: "원·달러 환율", market: "fx", category: "fx" },
];

import { z } from "zod";
import { cached } from "./cache.ts";
const symbols = {
  코스피: "^KS11",
  코스닥: "^KQ11",
  나스닥: "^IXIC",
  "S&P 500": "^GSPC",
  "원/달러": "KRW=X",
  "BTC/USD": "BTC-USD",
  "금 선물": "GC=F",
};
export function quote(data: unknown) {
  const { meta, indicators } = z
    .object({
      chart: z.object({
        result: z.array(
          z.object({
            meta: z.object({
              regularMarketPrice: z.number(),
              regularMarketTime: z.number(),
            }),
            indicators: z.object({
              quote: z.array(
                z.object({ close: z.number().nullable().array() }),
              ),
            }),
          }),
        ),
      }),
    })
    .parse(data).chart.result[0];
  const prev = indicators.quote[0].close
    .slice(0, -1)
    .reverse()
    .find((v) => v !== null);
  return {
    price: meta.regularMarketPrice,
    time: meta.regularMarketTime * 1000,
    change: prev ? (meta.regularMarketPrice / prev - 1) * 100 : null,
  };
}
export function finance() {
  return Promise.all(
    Object.entries(symbols).map(async ([name, id]) => ({
      name,
      ...(await cached(
        id,
        "https://query1.finance.yahoo.com/v8/finance/chart/" +
          encodeURIComponent(id) +
          "?interval=1d&range=5d",
        quote,
      )),
    })),
  );
}

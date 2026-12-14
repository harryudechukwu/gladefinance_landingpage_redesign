import Image from "next/image";
import type { CSSProperties } from "react";
import { PlayInView } from "./PlayInView";
import WORLD from "./world-map.json";

// The markets listed on gladefinance.co, pinned near each country's middle
// (nudged apart where neighbours crowd, e.g. GB / FR / DE).
const MARKETS = [
  { code: "us", name: "United States", lon: -98.5, lat: 39.5 },
  { code: "gb", name: "United Kingdom", lon: -2.5, lat: 54.6 },
  { code: "de", name: "Germany", lon: 11.5, lat: 51.5 },
  { code: "fr", name: "France", lon: 1.8, lat: 46 },
  { code: "ng", name: "Nigeria", lon: 8, lat: 9.6 },
  { code: "br", name: "Brazil", lon: -51.9, lat: -10.3 },
  { code: "za", name: "South Africa", lon: 24.7, lat: -29.5 },
  { code: "sa", name: "Saudi Arabia", lon: 44.5, lat: 24 },
  { code: "in", name: "India", lon: 78.9, lat: 22 },
  { code: "cn", name: "China", lon: 104, lat: 34 },
  { code: "sg", name: "Singapore", lon: 103.8, lat: 1.35 },
];

// public/map/world.svg is a Miller projection framed by the coastlines;
// scripts/generate-map.mjs writes its bounds to world-map.json.
const millerY = (lat: number) =>
  1.25 * Math.log(Math.tan(Math.PI / 4 + (0.4 * lat * Math.PI) / 180));

// Below lg the map zooms into the longitudes holding the pins and runs edge
// to edge, so the flags still fit on a phone: the outer box keeps the crop's
// aspect ratio and the full map is offset inside it.
const CROP = { west: -108, east: 112 };
const cropW = (CROP.east - CROP.west) / WORLD.lonSpan; // share of map width
const MAP_VARS = {
  "--map-ratio": `${WORLD.ratio}`,
  "--crop-aspect": `${cropW * WORLD.ratio}`,
  "--crop-w": `${100 / cropW}%`,
  "--crop-x": `${(-(CROP.west - WORLD.west) / WORLD.lonSpan / cropW) * 100}%`,
} as CSSProperties;

// Where the full map (and the pins over it) sits inside the visible box.
const MAP_FRAME = "top-0 left-(--crop-x) w-(--crop-w) lg:left-0 lg:w-full";

const position = (lon: number, lat: number): CSSProperties => ({
  left: `${(((lon - WORLD.west + 360) % 360) / WORLD.lonSpan) * 100}%`,
  top: `${((WORLD.top - millerY(lat)) / WORLD.millerSpan) * 100}%`,
});

// A teardrop of side --pin turned so its point sits 3px above the location;
// the head's centre is 0.707 × --pin above that point.
const PIN_BODY: CSSProperties = {
  transform:
    "translate(-50%, calc(-50% - 0.707 * var(--pin) - 3px)) rotate(-45deg)",
};
const PIN_LABEL: CSSProperties = {
  left: "calc(var(--pin) / 2 + 8px)",
  top: "calc(-0.707 * var(--pin) - 3px)",
};

// Southern pins paint last so their heads overlap the points of pins above.
const PINS = [...MARKETS].sort((a, b) => b.lat - a.lat);

export const Markets = () => (
  <section id="markets" className="overflow-hidden bg-[#06200f] text-white">
    <div className="mx-auto flex min-h-dvh w-full max-w-[1440px] flex-col justify-center px-6 py-20 lg:px-[72px] lg:py-14">
      <div className="text-center">
        <h2 className="text-[38px] leading-[0.95] font-semibold tracking-[-0.01em] md:text-[48px] md:leading-[0.9]">
          Built for Underserved Markets
          <br /> <span className="text-[#00c94f]">From Frontier to Global</span>
        </h2>
        <p className="mx-auto mt-5 max-w-[620px] font-inter text-base leading-[1.5] text-white/70 md:text-lg">
          In regions where traditional finance can’t keep up, Gladefinance
          provides fast, reliable solutions for importers and exporters. Hedge
          against local currency devaluation, scale into new markets, and manage
          your business with confidence.
        </p>
      </div>

      <PlayInView
        className="group/map @container relative -mx-6 mt-12 aspect-(--crop-aspect) overflow-hidden [--pin:clamp(18px,5cqw,30px)] lg:mx-auto lg:mt-14 lg:aspect-(--map-ratio) lg:w-full lg:max-w-[calc((100dvh-24rem)*var(--map-ratio))] lg:overflow-visible lg:[--pin:clamp(22px,2.4cqw,34px)]"
        style={MAP_VARS}
      >
        <Image
          src={`/map/world.svg?v=${WORLD.version}`}
          unoptimized
          alt=""
          width={1000}
          height={Math.round(1000 / WORLD.ratio)}
          draggable={false}
          className={`absolute h-auto max-w-none select-none ${MAP_FRAME}`}
        />
        <ul
          aria-label="Markets we serve"
          className={`absolute aspect-(--map-ratio) ${MAP_FRAME}`}
        >
          {PINS.map((market, i) => (
            <li
              key={market.code}
              className="absolute hover:z-10"
              style={position(market.lon, market.lat)}
            >
              <span className="sr-only">{market.name}</span>
              <span className="absolute size-1.5 -translate-1/2 rounded-full bg-[#00c94f] lg:size-2 ring-2 ring-[#06200f]" />
              <span
                className="absolute size-1.5 -translate-1/2 rounded-full border border-[#00c94f] opacity-0 lg:size-2 motion-safe:group-data-[inview=true]/map:animate-beacon"
                style={{ animationDelay: `${0.8 + i * 0.27}s` }}
              />
              <div
                aria-hidden="true"
                className="group/pin absolute opacity-0 transition-transform duration-200 hover:scale-110 motion-safe:group-data-[inview=true]/map:animate-pin-drop motion-reduce:opacity-100"
                style={{ animationDelay: `${0.1 + i * 0.09}s` }}
              >
                <div
                  className="absolute size-(--pin) rounded-[50%_50%_50%_0] bg-white p-[2px]"
                  style={PIN_BODY}
                >
                  <Image
                    src={`/flags/circle/${market.code}.svg`}
                    alt=""
                    width={32}
                    height={32}
                    className="size-full rotate-45"
                  />
                </div>
                <span
                  className="pointer-events-none absolute -translate-y-1/2 rounded-full bg-white px-2.5 py-1 font-inter text-xs font-medium whitespace-nowrap text-ink opacity-0 transition-opacity duration-200 group-hover/pin:opacity-100"
                  style={PIN_LABEL}
                >
                  {market.name}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </PlayInView>
    </div>
  </section>
);

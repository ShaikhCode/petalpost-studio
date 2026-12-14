import { useEffect, useRef } from "react";
import type { Gift } from "../lib/gift";

const poses = [
  [[0, 790]],
  [
    [-17, 770],
    [17, 720],
  ],
  [
    [-24, 730],
    [23, 760],
    [1, 590],
  ],
  [
    [-11, 790],
    [18, 765],
    [-35, 600],
    [8, 540],
  ],
  [
    [-19, 775],
    [15, 795],
    [-42, 625],
    [41, 640],
    [-4, 545],
  ],
  [
    [0, 810],
    [-28, 750],
    [29, 740],
    [-48, 580],
    [48, 580],
    [3, 550],
  ],
  [
    [-15, 820],
    [16, 810],
    [-39, 700],
    [40, 700],
    [0, 630],
    [-24, 490],
    [24, 490],
  ],
];
// Preserve the original luminance variation while warming petals only.
const assets = new Map<string, Promise<HTMLCanvasElement>>();
function asset(name: string, tint: string) {
  const key = name + tint;
  const existing = assets.get(key);
  if (existing) return existing;
  const value = (async () => {
    const img = new Image();
    img.src = "/" + name + ".webp";
    await img.decode();
    const sheet = document.createElement("canvas");
    sheet.width = img.width;
    sheet.height = img.height;
    const ctx = sheet.getContext("2d")!;
    ctx.drawImage(img, 0, 0);
    if (tint === "Peach" || tint === "Sage" || tint === "Gold") {
      const pixels = ctx.getImageData(0, 0, img.width, img.height);
      const d = pixels.data;
      for (let i = 0; i < d.length; i += 4) {
        if (!d[i + 3]) continue;
        const r = d[i],
          g = d[i + 1],
          b = d[i + 2];
        if (name === "bow") {
          const v = r * 0.83 + g * 0.68;
          d[i] = tint === "Gold" ? v * 1.46 : v * 0.84;
          d[i + 1] = v;
          d[i + 2] = v * (tint === "Gold" ? 0.46 : 0.72);
        } else if (i < d.length * 0.54 && r >= g && r >= b) {
          d[i] = r * 1.15 + g * 0.2;
          d[i + 1] = g * 0.65 + r * 0.48;
          d[i + 2] = b * 0.65 + r * 0.12;
        }
      }
      ctx.putImageData(pixels, 0, 0);
    }
    return sheet;
  })();
  assets.set(key, value);
  value.catch(() => assets.delete(key));
  return value;
}
export async function paint(
  canvas: HTMLCanvasElement,
  g: Pick<Gift, "flowers" | "tone" | "wrap" | "ribbon">,
) {
  const [images, bow] = await Promise.all([
    Promise.all(g.flowers.map((f) => asset(f, g.tone))),
    asset("bow", g.ribbon).catch(() => null),
  ]);
  const c = canvas.getContext("2d")!;
  c.setTransform(canvas.width / 1200, 0, 0, canvas.height / 1200, 0, 0);
  c.clearRect(0, 0, 1200, 1200);
  const kraft = g.wrap === "Kraft";
  const path = (d: string, color: string | CanvasGradient) => {
    c.fillStyle = color;
    c.fill(new Path2D(d));
  };
  const shade = (x: number, y: number, end: number, colors: string[]) => {
    const fill = c.createLinearGradient(x, y, end, y + 50);
    colors.forEach((v, i) => fill.addColorStop(i / (colors.length - 1), v));
    return fill;
  };
  const paper = (x: number, end: number) =>
    shade(
      x,
      720,
      end,
      kraft
        ? ["#aa7444", "#eac89a", "#be8d5b"]
        : ["#cec1ae", "#fffef4", "#e4dac7"],
    );
  if (g.wrap !== "None")
    path(
      "M165 480 L498 260 630 370 760 290 1040 512 661 920 555 920Z",
      paper(250, 980),
    );
  images.forEach((img, i) => {
    const [a, h] = poses[images.length - 1][i];
    c.save();
    c.translate(600, 890);
    c.rotate((a * Math.PI) / 180);
    const w =
      (images.length < 3 ? 790 : images.length < 5 ? 605 : 505) *
      (g.flowers[i] === "daisy" ? 0.82 : 1);
    c.shadowColor = "#28120342";
    c.shadowBlur = 12;
    c.shadowOffsetY = 8;
    c.fillStyle = "#56702a";
    c.fillRect(-9, -h + w * 0.65, 18, h - w * 0.65 + 172);
    c.drawImage(img, -w / 2, -h, w, w);
    c.restore();
  });
  if (g.wrap !== "None") {
    path(
      "M922 639 Q840 681 473 820 L536 910 712 1090 770 1060 673 919Z",
      paper(580, 930),
    );
    path(
      "M254 613 Q366 691 690 861 L653 925 520 1100 448 1065 532 910Z",
      paper(310, 640),
    );
  }
  if (bow) {
    c.shadowColor = "#35140944";
    c.shadowBlur = 12;
    c.shadowOffsetY = 9;
    c.drawImage(bow, 351, 808, 500, 333);
    return;
  }
  const colors = {
    Wine: ["#50152a", "#af4760", "#68172c"],
    Gold: ["#946226", "#fcdc8c", "#a57640"],
    Sage: ["#364c32", "#90a37c", "#44593b"],
  }[g.ribbon];
  path(
    "M594 891 Q541 930 391 1080 L453 1063 469 1104 606 911 779 1098 778 1048 833 1062 620 888Z",
    shade(440, 900, 800, colors),
  );
  for (const sign of [1, -1]) {
    c.save();
    c.translate(600, 890);
    c.scale(sign, 1);
    path(
      "M0 0 C-310 -217 -244 101 0 11 L0 -2 C-220 49 -209 -119 0 11",
      shade(-195, 0, 0, colors),
    );
    c.restore();
  }
  path(
    "M515 860 Q599 881 685 860 L672 912 Q600 930 531 910Z",
    shade(520, 880, 680, colors),
  );
  path(
    "M580 863 Q606 856 625 870 L617 921 576 915Z",
    shade(573, 870, 626, colors),
  );
}
export default function Bouquet({ gift }: { gift: Gift }) {
  const { flowers, tone, wrap, ribbon } = gift;
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let active = true;
    const el = ref.current!;
    const temp = document.createElement("canvas");
    temp.width = temp.height = el.width;
    paint(temp, { flowers, tone, wrap, ribbon })
      .then(() => {
        if (active) {
          const c = el.getContext("2d")!;
          c.clearRect(0, 0, el.width, el.height);
          c.drawImage(temp, 0, 0);
        }
      })
      .catch(() => {
        if (active) {
          const c = el.getContext("2d")!;
          c.clearRect(0, 0, el.width, el.height);
          c.font = "28px Georgia";
          c.fillText(
            "Flowers unavailable. Reload to retry.",
            30,
            el.height / 2,
          );
        }
      });
    return () => {
      active = false;
    };
  }, [flowers, tone, wrap, ribbon]);
  return (
    <canvas
      role="img"
      aria-label={"Bouquet of " + gift.flowers.join(", ")}
      ref={ref}
      width="1080"
      height="1080"
      style={{ width: "100%", height: "100%", objectFit: "contain" }}
    />
  );
}

import { paint } from "../components/Bouquet";
import { validate, type Gift } from "./gift";

// Render the music-box phrase to mono PCM so even the music needs no scripts.
async function musicBox() {
  const notes = [62, 69, 73, 76, 78, 73, 76, 69, 64, 69, 71, 76, 74, 73, 69, 66];
  const rate = 16000;
  const length = Math.ceil((notes.length * 0.6 + 3) * rate);
  const wave = new DataView(new ArrayBuffer(44 + length * 2));
  function ascii(offset: number, text: string) {
    [...text].forEach((char, i) => wave.setUint8(offset + i, char.charCodeAt(0)));
  }
  ascii(0, "RIFF");
  wave.setUint32(4, wave.byteLength - 8, true);
  ascii(8, "WAVEfmt ");
  wave.setUint32(16, 16, true);
  wave.setUint16(20, 1, true);
  wave.setUint16(22, 1, true);
  wave.setUint32(24, rate, true);
  wave.setUint32(28, rate * 2, true);
  wave.setUint16(32, 2, true);
  wave.setUint16(34, 16, true);
  ascii(36, "data");
  wave.setUint32(40, length * 2, true);
  notes.forEach((midi, i) => {
    const frequency = 440 * 2 ** ((midi - 69) / 12);
    for (let j = 0; j < 3 * rate; j++) {
      const t = j / rate;
      const amplitude = Math.min(1, t / 0.03) * Math.exp(-2.3 * t);
      const sample = amplitude * 9500 * Math.sin(2 * Math.PI * frequency * t);
      const pos = 44 + 2 * (i * 9600 + j);
      wave.setInt16(pos, wave.getInt16(pos, true) + sample, true);
    }
  });
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(new Blob([wave], { type: "audio/wav" }));
  });
}

const styles = `
*{box-sizing:border-box}
body{margin:0;background:#f4eee5;color:#244638;font:20px Georgia,serif}
main{display:grid;align-content:center;justify-items:center;min-height:100vh;min-height:100svh;padding:24px;text-align:center;overflow-wrap:anywhere}
details{width:min(100%,860px);min-width:0}
summary{cursor:pointer;list-style:none;width:fit-content;max-width:100%;margin:auto}
summary::-webkit-details-marker{display:none}
.cover{display:grid;justify-items:center;gap:24px}
.envelope{position:relative;width:min(72vw,350px);aspect-ratio:1.6;background:#ede0ca;box-shadow:0 14px 32px #51372425}
.envelope:before{content:"";position:absolute;inset:0;background:#fffbef;clip-path:polygon(0 0,100% 0,50% 65%)}
.envelope:after{content:"✽";display:grid;place-items:center;position:absolute;inset:57% auto auto 50%;transform:translate(-50%,-50%);background:#792742;border:4px double #c39580;border-radius:50%;width:42px;height:42px;color:#fff3dd;font-size:28px}
.title{font-size:clamp(30px,6vw,52px);font-style:italic;max-width:100%}
.action{display:inline-block;padding:15px 28px;border-radius:30px;font:16px system-ui;color:white;background:#214433}
summary:hover .action{background:#74243e}
.replay,details[open] .cover{display:none}
details[open] .replay{display:inline-block}
article{display:grid;grid-template-columns:1fr 1fr;align-items:center;margin:24px auto}
img{display:block;width:100%}
section{padding:clamp(20px,4vw,48px);box-shadow:0 8px 28px #51372412}
.Cream section{background:#fffdf7}.Blush section{background:#fff1ef}
h1{font-size:1.45em;font-style:italic;font-weight:normal;color:#70283d}
p{line-height:1.55;white-space:pre-wrap}
audio{max-width:100%;margin-top:20px}
@media(max-width:680px){article{grid-template-columns:100%}img{max-width:42vh;margin:auto}body{font-size:18px}}
@media(prefers-reduced-motion:no-preference){details[open] article{animation:reveal .75s ease-out}@keyframes reveal{from{opacity:0;transform:translateY(18px)}}}
@media print{summary,audio{display:none}}
`;

export async function downloadGift(input: Gift) {
  const gift = validate(input);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1200;
  await paint(canvas, gift);
  const image = canvas.toDataURL("image/webp", 0.94);
  if (!image.startsWith("data:image/")) throw new Error("Canvas unavailable");

  // Only browser-generated data URLs, validated enums and static markup are
  // interpolated. Personal text is serialized through DOM text nodes.
  const doc = document.implementation.createHTMLDocument("A bouquet for you");
  doc.head.insertAdjacentHTML("afterbegin", `
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; media-src data:; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>${styles}</style>`);
  doc.documentElement.lang = "en";
  doc.body.className = gift.paper;
  doc.body.innerHTML = `<main>
<details>
<summary>
<span class="cover"><span class="envelope" aria-hidden="true"></span>
<span class="title">For <bdi></bdi></span><span class="action">Open gift</span></span>
<span class="action replay">Replay</span>
</summary>
<article>
<img width="1200" style="height:auto" alt="Bouquet of ${gift.flowers.join(", ")}" src="${image}">
<section><h1>For <bdi></bdi></h1><p dir="auto"></p><i dir="auto"></i></section>
</article>
</details>
${gift.music ? `<audio aria-label="Music box" controls preload="metadata" src="${await musicBox()}"></audio>` : ""}
</main>`;
  for (const node of doc.querySelectorAll("bdi")) {
    node.textContent = gift.to.trim() || "you";
  }
  doc.querySelector("p")!.textContent = gift.note.trim() || "Some flowers never wilt.";
  doc.querySelector("i")!.textContent = gift.from.trim() ? "— " + gift.from : "";

  const file = new Blob(["<!doctype html>", doc.documentElement.outerHTML], {
    type: "text/html;charset=utf-8",
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = "petalpost-studio.html";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

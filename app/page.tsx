"use client";
import { useState, useEffect } from "react";
import Image from "next/image";
import dynamic from "next/dynamic";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowLeft,
  Undo2,
  Redo2,
  RotateCcw,
  Plus,
  Minus,
  Box,
  Mail,
  Flower2,
  Send,
  Download,
} from "lucide-react";
import {
  type Gift,
  type Flower,
  decode,
  initial,
  isLegacy,
  occasions,
  validate,
} from "../lib/gift";
import Bouquet, { paint } from "../components/Bouquet";
import Share from "../components/Share";
const Recipient = dynamic(() => import("../components/Recipient"));
const Scene = dynamic(() => import("../components/Scene"), {
  ssr: false,
  loading: () => <p>Preparing the 3D view…</p>,
});
const flowers: Record<Flower, string> = {
  rose: "Devotion",
  peony: "Good fortune",
  tulip: "Affection",
  daisy: "Joy",
};
const collection: [string, Flower[], Gift["ribbon"]][] = [
  ["Love in Bloom", initial.flowers, "Wine"],
  ["Morning Light", ["daisy", "tulip", "daisy", "tulip", "daisy"], "Gold"],
  ["Soft Embrace", ["peony", "peony", "peony"], "Sage"],
];
const key = "petalpost-v4";
export default function Page() {
  const [step, go] = useState("home");
  const [history, setHistory] = useState([initial]);
  const [index, at] = useState(0);
  const gift = history[index];
  const [incoming, setIncoming] = useState<Gift>();
  const [draft, setDraft] = useState<Gift>();
  const [three, show] = useState(false);
  const [error, warn] = useState("");
  useEffect(() => {
    function route() {
      const hash = location.hash;
      if (hash.startsWith("#gift")) {
        if (isLegacy(hash)) {
          location.replace("/legacy.html" + hash);
          return;
        }
        try {
          setIncoming(decode(hash));
          go("gift");
        } catch {
          go("invalid");
        }
      } else if (!hash || hash === "#collection" || hash === "#how") go("home");
    }
    route();
    requestAnimationFrame(() => {
      document.documentElement.style.visibility = "";
    });
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const restored = validate(JSON.parse(raw));
        queueMicrotask(() => setDraft(restored));
      }
    } catch {}
    window.addEventListener("hashchange", route);
    return () => window.removeEventListener("hashchange", route);
  }, []);
  function navigate(to: string) {
    window.history.replaceState(null, "", location.pathname);
    go(to);
    window.scrollTo(0, 0);
  }
  function save(g: Gift) {
    setDraft(g);
    try {
      localStorage.setItem(key, JSON.stringify(g));
    } catch {
      warn("Draft storage unavailable. Keep this tab open.");
    }
  }
  function start(g: Gift) {
    setHistory([g]);
    at(0);
    show(false);
    navigate("studio");
  }
  function change(p: Partial<Gift>) {
    const g = { ...gift, ...p };
    const next = [...history.slice(0, index + 1), g].slice(-80);
    setHistory(next);
    at(next.length - 1);
    save(g);
  }
  function jump(i: number) {
    at(i);
    save(history[i]);
  }
  async function download() {
    try {
      const c = document.createElement("canvas");
      c.width = c.height = 1440;
      await paint(c, gift);
      const ctx = c.getContext("2d")!;
      ctx.globalCompositeOperation = "destination-over";
      ctx.fillStyle = "#faf5eb";
      ctx.fillRect(0, 0, 1200, 1200);
      const a = document.createElement("a");
      a.href = c.toDataURL();
      a.download = "PetalPost.png";
      a.click();
    } catch {
      warn("Could not create the PNG. Please reload and retry.");
    }
  }
  if (step === "gift" && incoming) return <Recipient gift={incoming} />;
  if (step === "preview")
    return <Recipient gift={gift} onClose={() => navigate("letter")} />;
  if (step === "invalid")
    return (
      <main className="p-10">
        <h2>This gift link is incomplete or damaged.</h2>
        <p>Ask the sender for the full link.</p>
        <button className="primary" onClick={() => navigate("home")}>
          Go to PetalPost
        </button>
      </main>
    );
  const home = step === "home";
  const create = () => start(initial);
  return (
    <>
      <header>
        <button className="brand" onClick={() => navigate("home")}>
          <svg
            width="34"
            height="42"
            viewBox="0 0 36 46"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          >
            <path d="M18 44V23C8 21 6 13 6 6Q21 9 18 23C18 13 24 7 30 6Q31 21 18 23M12 8L18 2 24 8M18 40Q3 39 2 24Q14 28 18 40M18 44Q18 29 34 25Q32 40 18 44" />
          </svg>
          PetalPost
        </button>
        {home ? (
          <>
            <nav>
              <a href="#collection">Bouquets</a>
              <a href="#how">How it works</a>
            </nav>
            <button
              className="outlineBtn"
              onClick={() => start(draft || initial)}
            >
              {draft ? "Resume draft" : "Bouquet studio"} <ArrowUpRight />
            </button>
          </>
        ) : (
          <button onClick={() => navigate("home")}>
            <ArrowLeft /> Home
          </button>
        )}
      </header>
      {home ? (
        <main>
          <section className="hero">
            <link
              rel="preload"
              as="image"
              href="/small.webp"
              media="(max-width: 680px)"
              fetchPriority="high"
            />
            <link
              rel="preload"
              as="image"
              href="/flowers.webp"
              media="(min-width: 681px)"
              fetchPriority="high"
            />
            <div className="intro">
              <small>Digital flower atelier</small>
              <h1>
                Some flowers
                <br />
                <em>never wilt.</em>
              </h1>
              <p>
                Create a digital bouquet, add a personal letter, and send it to
                someone special with a single link.
              </p>
              <button className="primary" onClick={create}>
                Create a bouquet <ArrowRight />
              </button>
              <div className="fine">
                Free to send <span>✳</span> No sign-up needed
              </div>
            </div>
          </section>
          <section id="collection">
            <small>The collection</small>
            <h2>Curated bouquets</h2>
            <div className="cards">
              {collection.map(([name, list, ribbon], index) => {
                const g = { ...initial, flowers: list, ribbon };
                return (
                  <button key={name} onClick={() => start(g)}>
                    <div>
                      <Image
                        unoptimized
                        loading="eager"
                        width={640}
                        height={640}
                        src={"/collection" + index + ".webp"}
                        alt={"Bouquet of " + list.join(", ")}
                      />
                    </div>
                    {name}
                    <ArrowUpRight />
                  </button>
                );
              })}
            </div>
          </section>
          {draft && (
            <div className="text-center pb-6">
              <button
                onClick={() => {
                  try {
                    localStorage.removeItem(key);
                    setDraft(undefined);
                    setHistory([initial]);
                    at(0);
                  } catch {
                    warn("Storage is unavailable");
                  }
                }}
              >
                Delete local draft
              </button>
            </div>
          )}
          <section id="how">
            <h2>How it works</h2>
            <div className="cards">
              <p>
                <Flower2 />
                Choose up to seven stems and finish with a ribbon.
              </p>
              <p>
                <Mail />
                Write a letter and preview the gift as it will arrive.
              </p>
              <p>
                <Send />
                Send the link. Anyone with it can open the gift.
              </p>
            </div>
          </section>
        </main>
      ) : (
        <main className="studio">
          <section className="stage">
            {three ? (
              <Scene
                gift={gift}
                onFail={() => {
                  show(false);
                  warn("3D unavailable. Showing the still bouquet.");
                }}
              />
            ) : (
              <Bouquet gift={gift} />
            )}
            <button
              className="view"
              onClick={() => {
                if (!three) {
                  const probe = document
                    .createElement("canvas")
                    .getContext("webgl2");
                  if (!probe) {
                    warn("3D unavailable. Showing the still bouquet.");
                    return;
                  }
                  probe.getExtension("WEBGL_lose_context")?.loseContext();
                }
                show(!three);
                warn("");
              }}
            >
              <Box />
              {three ? "Back to still" : "View in 3D"}
            </button>
          </section>
          <section className="panel">
            {error && <p role="alert">{error}</p>}
            {step === "studio" ? (
              <>
                <div className="row">
                  <small>Bouquet studio</small>
                  <button
                    aria-label="Undo"
                    disabled={!index}
                    onClick={() => jump(index - 1)}
                  >
                    <Undo2 />
                  </button>
                  <button
                    aria-label="Redo"
                    disabled={index === history.length - 1}
                    onClick={() => jump(index + 1)}
                  >
                    <Redo2 />
                  </button>
                  <button aria-label="Reset" onClick={() => change(initial)}>
                    <RotateCcw />
                  </button>
                </div>
                <h2>Choose your blooms</h2>
                <p aria-live="polite">{gift.flowers.length} of 7 stems</p>
                {(Object.keys(flowers) as Flower[]).map((f) => {
                  const n = gift.flowers.filter((x) => x === f).length;
                  return (
                    <div className="row stem" key={f}>
                      <div
                        className="bud"
                        style={{ backgroundImage: "url(/" + f + ".webp)" }}
                      />
                      <div>
                        {f}
                        <p>{flowers[f]}</p>
                      </div>
                      <button
                        aria-label={"Remove " + f}
                        disabled={!n || gift.flowers.length === 1}
                        onClick={() =>
                          change({
                            flowers: gift.flowers.filter(
                              (_, i) => i !== gift.flowers.lastIndexOf(f),
                            ),
                          })
                        }
                      >
                        <Minus />
                      </button>
                      {n}
                      <button
                        aria-label={"Add " + f}
                        disabled={gift.flowers.length >= 7}
                        onClick={() =>
                          change({ flowers: [...gift.flowers, f] })
                        }
                      >
                        <Plus />
                      </button>
                    </div>
                  );
                })}
                <div className="row">
                  <label>
                    Palette
                    <select
                      value={gift.tone}
                      onChange={(e) =>
                        change({ tone: e.target.value as Gift["tone"] })
                      }
                    >
                      <option>Classic</option>
                      <option>Peach</option>
                    </select>
                  </label>
                  <label>
                    Wrapping
                    <select
                      value={gift.wrap}
                      onChange={(e) =>
                        change({ wrap: e.target.value as Gift["wrap"] })
                      }
                    >
                      {["Ivory", "Kraft", "None"].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Ribbon
                    <select
                      value={gift.ribbon}
                      onChange={(e) =>
                        change({ ribbon: e.target.value as Gift["ribbon"] })
                      }
                    >
                      {["Wine", "Sage", "Gold"].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <button className="primary" onClick={() => navigate("letter")}>
                  Write a letter <ArrowRight />
                </button>
              </>
            ) : step === "letter" ? (
              <>
                <button onClick={() => navigate("studio")}>
                  <ArrowLeft /> Edit bouquet
                </button>
                <h2>Your letter</h2>
                <p>Edits are saved in this browser.</p>
                <div className="row">
                  {(["to", "from"] as const).map((k) => (
                    <label key={k}>
                      {k === "to" ? "To" : "From"}
                      <input
                        maxLength={40}
                        value={gift[k]}
                        onChange={(e) => change({ [k]: e.target.value })}
                      />
                    </label>
                  ))}
                </div>
                <label>
                  Message
                  <textarea
                    rows={4}
                    maxLength={660}
                    value={gift.note}
                    onChange={(e) => change({ note: e.target.value })}
                  />
                </label>
                <div className="row">
                  <label>
                    Occasion
                    <select
                      value={gift.occasion}
                      onChange={(e) => change({ occasion: e.target.value })}
                    >
                      {occasions.map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Paper
                    <select
                      value={gift.paper}
                      onChange={(e) =>
                        change({ paper: e.target.value as Gift["paper"] })
                      }
                    >
                      <option>Cream</option>
                      <option>Blush</option>
                    </select>
                  </label>
                </div>
                <label>
                  <input
                    type="checkbox"
                    checked={gift.music}
                    onChange={(e) => change({ music: e.target.checked })}
                  />{" "}
                  Include music
                </label>
                <div className="row">
                  <button onClick={() => navigate("preview")}>
                    Preview gift
                  </button>
                  <button className="primary" onClick={() => navigate("share")}>
                    Share gift <ArrowRight />
                  </button>
                </div>
              </>
            ) : (
              <>
                <button onClick={() => navigate("letter")}>
                  <ArrowLeft /> Edit letter
                </button>
                <h2>Send your bouquet</h2>
                <Share gift={gift} />
                <button onClick={download}>
                  <Download />
                  Download bouquet PNG
                </button>
              </>
            )}
          </section>
        </main>
      )}
    </>
  );
}

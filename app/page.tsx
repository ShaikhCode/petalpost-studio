"use client";
import { useState, useEffect, useRef, useSyncExternalStore } from "react";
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
const Recipient = dynamic(() => import("../components/Recipient"), {
  loading: () => (
    <main className="opening" role="status">
      <Flower2 />
      Preparing your bouquet...
    </main>
  ),
});
const Scene = dynamic(() => import("../components/Scene"), {
  ssr: false,
  loading: () => <p>Preparing the 3D view…</p>,
});
const flowers: Record<Flower, string> = {
  rose: "Devotion",
  peony: "Good fortune",
  tulip: "Affection",
  daisy: "Joy",
  sunflower: "Adoration",
  lily: "Renewal",
  hydrangea: "Gratitude",
  anemone: "Anticipation",
};
const collection: [string, Flower[], Gift["ribbon"]][] = [
  ["Love in Bloom", initial.flowers, "Wine"],
  ["Morning Light", ["daisy", "tulip", "daisy", "tulip", "daisy"], "Gold"],
  ["Soft Embrace", ["peony", "peony", "peony"], "Sage"],
  [
    "Golden Hour",
    ["sunflower", "daisy", "daisy", "sunflower", "sunflower"],
    "Gold",
  ],
  [
    "Blue Reverie",
    ["hydrangea", "lily", "anemone", "hydrangea", "lily"],
    "Sage",
  ],
  ["Wild Romance", ["anemone", "peony", "lily", "rose", "anemone"], "Wine"],
];
const recommendations: Record<string, [number, string]> = {
  Romance: [
    0,
    "If I could keep one ordinary moment forever, it would be a quiet morning with you.",
  ],
  Birthday: [
    1,
    "I hope this next year brings you more of the things that make you lose track of time. Happy birthday!",
  ],
  Friendship: [
    3,
    "I still laugh about the stories only we understand. Thank you for being my person.",
  ],
  Appreciation: [
    4,
    "You showed up when I needed it most. I remember, and I am grateful.",
  ],
  Apology: [
    2,
    "I am sorry I hurt you. I want to listen and understand what I can do differently.",
  ],
  Celebration: [
    5,
    "I know how much work went into this. I am so proud of you!",
  ],
};
const key = "petalpost-v4";
// Server-rendered controls must wait for React event handlers on slow links.
const subscribe = () => () => {};
const inBrowser = () => true;
const onServer = () => false;
export default function Page() {
  const ready = useSyncExternalStore(subscribe, inBrowser, onServer);
  const [step, go] = useState("home");
  const [history, setHistory] = useState([initial]);
  const [index, at] = useState(0);
  const gift = history[index];
  const about = useRef<HTMLDialogElement>(null);
  const [pick, setPick] = useState("");
  const [preset, list, ribbon] = collection[recommendations[gift.occasion][0]];
  const [suggest, setSuggest] = useState(false);
  const [persisted, setPersisted] = useState(true);
  const [incoming, setIncoming] = useState<{ hash: string; gift: Gift }>();
  const [draft, setDraft] = useState<Gift>();
  const [three, show] = useState(false);
  const [error, warn] = useState("");
  useEffect(() => {
    function route(event?: HashChangeEvent) {
      const hash = event ? new URL(event.newURL).hash : location.hash;
      if (hash.startsWith("#gift")) {
        if (isLegacy(hash)) {
          location.replace("/legacy.html" + hash);
          return;
        }
        try {
          setIncoming({ hash, gift: decode(hash) });
          go("gift");
        } catch {
          go("invalid");
        }
      } else go("home");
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
    } catch {
      queueMicrotask(() => setPersisted(false));
    }
    window.addEventListener("hashchange", route);
    return () => window.removeEventListener("hashchange", route);
  }, []);
  function navigate(to: string) {
    // Avoid scheduling a router update during a step change. In WebKit a
    // late replaceState can otherwise erase an incoming gift fragment.
    if (location.hash || location.search)
      window.history.replaceState(null, "", location.pathname);
    go(to);
    window.scrollTo(0, 0);
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLElement>(".panel h2, .intro h1")
        ?.focus({ preventScroll: true }),
    );
  }
  function save(g: Gift) {
    setDraft(g);
    try {
      localStorage.setItem(key, JSON.stringify(g));
      setPersisted(true);
    } catch {
      setPersisted(false);
    }
  }
  function start(g: Gift) {
    setPick("");
    setSuggest(false);
    warn("");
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
      a.download = "petalpost-studio.png";
      a.click();
    } catch {
      warn("Could not create the PNG. Please reload and retry.");
    }
  }
  if (step === "gift" && incoming)
    return <Recipient key={incoming.hash} gift={incoming.gift} />;
  if (step === "preview")
    return <Recipient gift={gift} onClose={() => navigate("letter")} />;
  if (step === "invalid")
    return (
      <main className="invalid">
        <Flower2 />
        <h2>This gift link is incomplete or damaged.</h2>
        <p>Ask the sender for the full link.</p>
        <button className="primary" onClick={() => navigate("home")}>
          Go to PetalPost Studio
        </button>
      </main>
    );
  const home = step === "home";
  const create = () => start(initial);
  return (
    <>
      <header>
        <button
          disabled={!ready}
          className="brand"
          onClick={() => navigate("home")}
        >
          <Image unoptimized src="/icon.svg" alt="" width={39} height={46} />
          <span>
            PetalPost <b>Studio</b>
          </span>
        </button>
        {home ? (
          <>
            <nav>
              <a href="#collection">Bouquets</a>
              <a href="#how">How it works</a>
            </nav>
            <button
              disabled={!ready}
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
              <h1 tabIndex={-1}>
                Some flowers
                <br />
                <em>never wilt.</em>
              </h1>
              <p>
                Create a digital bouquet, add a personal letter, and send it to
                someone special with a single link.
              </p>
              <button
                className="primary"
                disabled={!ready}
                aria-busy={!ready}
                onClick={create}
              >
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
            <div
              className="occasion-filter"
              aria-label="Filter by occasion"
              role="group"
            >
              {["", ...occasions].map((occasion) => (
                <button
                  disabled={!ready}
                  key={occasion}
                  aria-pressed={pick === occasion}
                  onClick={() => setPick(occasion)}
                >
                  {occasion || "All bouquets"}
                </button>
              ))}
            </div>
            <div className="cards" data-filtered={!!pick}>
              {collection.map(([name, list, ribbon], index) => {
                if (pick && recommendations[pick][0] !== index) return null;
                const g = {
                  ...initial,
                  flowers: list,
                  ribbon,
                  occasion:
                    pick ||
                    occasions.find((o) => recommendations[o][0] === index) ||
                    initial.occasion,
                };
                return (
                  <button disabled={!ready} key={name} onClick={() => start(g)}>
                    <div>
                      <Image
                        unoptimized
                        loading={index < 3 ? "eager" : "lazy"}
                        width={480}
                        height={480}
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
          <footer className="site-end">
            <span>PetalPost Studio</span>
            <button
              disabled={!ready}
              onClick={() => about.current?.showModal()}
            >
              About &amp; privacy
            </button>
          </footer>
          <dialog
            className="about"
            ref={about}
            aria-label="About PetalPost Studio"
          >
            <small>About the studio</small>
            <h2>Some flowers never wilt.</h2>
            <p>
              PetalPost Studio is a free digital florist. Arrange a handful of
              flowers and send a letter someone can open again and again.
            </p>
            <h3>Your gift and privacy</h3>
            <p>
              Edits stay in this browser. Anyone with the link or downloaded
              file can read the letter. There is no account or server copy to
              revoke.
            </p>
            <h3>How we build a bouquet</h3>
            <p>
              The studio layers botanical cutouts in your browser. The optional
              3D study uses hand-coded petals and leaves. Gifts use the still
              arrangement.
            </p>
            <button className="primary" onClick={() => about.current?.close()}>
              Close
            </button>
          </dialog>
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
            {!persisted && (
              <p role="alert">
                Local saving is unavailable. Keep this tab open until you share.
              </p>
            )}
            {error && <p role="alert">{error}</p>}
            {step === "studio" ? (
              <>
                <div className="row">
                  <small>Bouquet studio</small>
                  <button
                    title="Undo"
                    aria-label="Undo"
                    disabled={!index}
                    onClick={() => jump(index - 1)}
                  >
                    <Undo2 />
                  </button>
                  <button
                    title="Redo"
                    aria-label="Redo"
                    disabled={index === history.length - 1}
                    onClick={() => jump(index + 1)}
                  >
                    <Redo2 />
                  </button>
                  <button
                    title="Reset arrangement and letter"
                    aria-label="Reset"
                    onClick={() => change(initial)}
                  >
                    <RotateCcw />
                  </button>
                </div>
                <h2 tabIndex={-1}>Choose your blooms</h2>
                <details className="recommend">
                  <summary>Find flowers for an occasion</summary>
                  <label>
                    Occasion
                    <select
                      value={gift.occasion}
                      onChange={(e) => change({ occasion: e.target.value })}
                    >
                      {occasions.map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                  </label>
                  <button onClick={() => change({ flowers: list, ribbon })}>
                    Use {preset} <ArrowRight />
                  </button>
                </details>
                <p aria-live="polite">{gift.flowers.length} of 7 stems</p>
                <div className="flower-list">
                  {(Object.keys(flowers) as Flower[]).map((f) => {
                    const n = gift.flowers.filter((x) => x === f).length;
                    return (
                      <div className="row stem" key={f}>
                        <div
                          className="bud"
                          style={{
                            backgroundImage: "url(/" + f + "-thumb.webp)",
                          }}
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
                </div>
                <div className="row">
                  <label>
                    <span className="sample" data-color={gift.tone} /> Palette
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
                    <span className="sample" data-color={gift.wrap} /> Wrapping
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
                    <span className="sample" data-color={gift.ribbon} /> Ribbon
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
                <button
                  className="primary next-step"
                  onClick={() => navigate("letter")}
                >
                  Write a letter <ArrowRight />
                </button>
              </>
            ) : step === "letter" ? (
              <>
                <button onClick={() => navigate("studio")}>
                  <ArrowLeft /> Edit bouquet
                </button>
                <h2 tabIndex={-1}>Your letter</h2>
                {persisted && <p>Edits are saved in this browser.</p>}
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
                <label htmlFor="gift-note">Message</label>
                <textarea
                  id="gift-note"
                  className="stationery"
                  data-paper={gift.paper}
                  rows={4}
                  maxLength={660}
                  value={gift.note}
                  onChange={(e) => change({ note: e.target.value })}
                />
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
                <div className="inspiration">
                  <button
                    aria-expanded={suggest}
                    onClick={() => setSuggest(!suggest)}
                  >
                    <Flower2 />
                    {suggest ? "Hide suggestion" : "Suggest a message"}
                  </button>
                  {suggest && (
                    <div>
                      <p>{recommendations[gift.occasion][1]}</p>
                      <button
                        onClick={() => {
                          change({ note: recommendations[gift.occasion][1] });
                          setSuggest(false);
                        }}
                      >
                        {gift.note ? "Replace my message" : "Use this message"}
                      </button>
                    </div>
                  )}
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
                <h2 tabIndex={-1}>Send your bouquet</h2>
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

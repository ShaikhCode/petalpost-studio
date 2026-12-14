"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { encode, type Gift } from "../lib/gift";

// The origin is only known on the client. Never forward tracking parameters.
const subscribe = () => () => {};
const clientBase = () => location.origin + location.pathname;
const serverBase = () => "";

function QR({ url }: { url: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState("Preparing QR code…");

  useEffect(() => {
    let active = true;
    async function draw() {
      const qr = await import("qrcode");
      if (!active || !canvas.current) return;
      const output = canvas.current;
      await qr.toCanvas(output, url, {
        errorCorrectionLevel: url.length > 2150 ? "L" : "M",
        margin: 4,
        scale: 5,
      });
      // qrcode sets both CSS dimensions in pixels. Keep a square when constrained.
      output.style.height = "auto";
      if (active) setStatus("");
    }
    draw().catch(() => {
      if (active)
        setStatus("QR code unavailable. Try a shorter note or copy the link.");
    });
    return () => {
      active = false;
    };
  }, [url]);

  return (
    <div style={{ marginBlock: 12 }}>
      <span role="status">{status}</span>
      <canvas
        ref={canvas}
        hidden={!!status}
        role="img"
        aria-label="Scan to open this bouquet"
        style={{ maxWidth: "min(100%, 360px)", height: "auto" }}
      />
    </div>
  );
}

function ShareOptions({ url, gift }: { url: string; gift: Gift }) {
  const field = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const [showQR, setShowQR] = useState(false);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    setMessage("Preparing your offline gift…");
    try {
      const { downloadGift } = await import("../lib/export");
      await downloadGift(gift);
      setMessage("Open the downloaded HTML file in a browser, even offline.");
    } catch {
      setMessage("Couldn’t create the file. Check your connection and retry.");
    } finally {
      setSaving(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Link copied.");
    } catch {
      field.current?.focus();
      field.current?.select();
      setMessage(
        "Copy the selected link manually. Clipboard access is unavailable.",
      );
    }
  }

  async function share() {
    setMessage("");
    try {
      await navigator.share({ title: "A bouquet for you", url });
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) {
        setMessage("Sharing is unavailable here. Try copying the link.");
      }
    }
  }

  return (
    <section aria-label="Share your bouquet">
      <label>
        Gift link
        <input
          readOnly
          ref={field}
          value={url}
          onFocus={(event) => event.currentTarget.select()}
          style={{ display: "block", width: "100%", minWidth: 0 }}
        />
      </label>
      <p style={{ fontSize: "0.875rem", marginBlock: 12 }}>
        Anyone with this link can read your note. Later edits create a different
        link.
      </p>
      <div className="row" style={{ flexWrap: "wrap", alignItems: "center" }}>
        <button type="button" className="primary" onClick={copy}>
          Copy link
        </button>
        {typeof navigator.share === "function" && (
          <button type="button" onClick={share}>
            Share…
          </button>
        )}
        <a
          href={
            "https://wa.me/?text=" +
            encodeURIComponent("A bouquet for you 🌷 " + url)
          }
          target="_blank"
          rel="noopener noreferrer"
          style={{ textDecoration: "underline", padding: "12px 6px" }}
        >
          WhatsApp
        </a>
        <button
          type="button"
          aria-expanded={showQR}
          onClick={() => setShowQR(!showQR)}
        >
          {showQR ? "Hide QR code" : "Show QR code"}
        </button>
        <button type="button" disabled={saving} onClick={save}>
          Download offline gift HTML
        </button>
      </div>
      <p role="status">{message}</p>
      {showQR && <QR url={url} />}
    </section>
  );
}

export default function Share({ gift }: { gift: Gift }) {
  const base = useSyncExternalStore(subscribe, clientBase, serverBase);
  if (!base) return <p role="status">Preparing link…</p>;
  let url: string;
  try {
    url = base + encode(gift);
  } catch {
    return <p role="alert">Check your flowers and note before sharing.</p>;
  }
  return <ShareOptions key={url} url={url} gift={gift} />;
}

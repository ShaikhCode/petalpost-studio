import { unzlibSync, zlibSync } from "fflate";

export const species = [
  "rose",
  "peony",
  "tulip",
  "daisy",
  "sunflower",
  "lily",
  "hydrangea",
  "anemone",
] as const;
export type Flower = (typeof species)[number];
export const occasions = [
  "Romance",
  "Birthday",
  "Friendship",
  "Appreciation",
  "Apology",
  "Celebration",
];

export type Gift = {
  tone: "Classic" | "Peach";
  flowers: Flower[];
  wrap: "Ivory" | "Kraft" | "None";
  ribbon: "Wine" | "Sage" | "Gold";
  paper: "Cream" | "Blush";
  occasion: string;
  to: string;
  from: string;
  note: string;
  music: boolean;
};

export const initial: Gift = {
  tone: "Classic",
  flowers: ["rose", "peony", "rose", "daisy", "peony"],
  wrap: "Ivory",
  ribbon: "Wine",
  paper: "Cream",
  occasion: occasions[0],
  to: "",
  from: "",
  note: "",
  music: false,
};

const prefix = "#gift=4.";
const maxBytes = 4096;

function check(valid: unknown): asserts valid {
  if (!valid) throw new Error("Invalid PetalPost Studio gift");
}

function option<const T extends string>(
  value: unknown,
  options: readonly T[],
): T {
  const match = options.find((item) => item === value);
  check(match);
  return match;
}

function plainText(value: unknown, limit: number) {
  check(typeof value === "string" && value.length <= limit);
  // Keep Unicode, tabs and line breaks. Render only as text nodes in the UI.
  return Array.from(value)
    .filter((char) => char >= " " || "\r\n\t".includes(char))
    .join("");
}

/** Both drafts and shared links cross a trust boundary. Only copy known fields. */
export function validate(value: unknown): Gift {
  check(value && typeof value === "object" && !Array.isArray(value));
  const data = value as Record<string, unknown>;
  const { flowers, music } = data;
  check(Array.isArray(flowers) && flowers.length >= 1 && flowers.length <= 7);
  check(typeof music === "boolean");
  return {
    flowers: Array.from(flowers, (flower) => option(flower, species)),
    wrap: option(data.wrap, ["Ivory", "Kraft", "None"]),
    ribbon: option(data.ribbon, ["Wine", "Sage", "Gold"]),
    paper: option(data.paper, ["Cream", "Blush"]),
    occasion: option(data.occasion, occasions),
    to: plainText(data.to, 40),
    from: plainText(data.from, 40),
    note: plainText(data.note, 660),
    tone: option(data.tone, ["Classic", "Peach"]),
    music,
  };
}

function base64url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}

function unpack(payload: string) {
  check(payload.length <= 7000 && /^[A-Za-z0-9_-]+$/.test(payload));
  const binary = atob(payload.replaceAll("-", "+").replaceAll("_", "/"));
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  check(base64url(bytes) === payload);
  return bytes;
}

function parse(bytes: Uint8Array): unknown {
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
}

export function encode(gift: Gift) {
  const bytes = new TextEncoder().encode(JSON.stringify(validate(gift)));
  check(bytes.length <= maxBytes);
  return prefix + base64url(zlibSync(bytes));
}

export function decode(hash: string): Gift {
  check(hash.startsWith(prefix));
  const packed = unpack(hash.slice(prefix.length));
  // fflate truncates output to the supplied buffer. Reserve a sentinel byte
  // to distinguish a complete maximum-size gift from an oversized payload.
  const bytes = unzlibSync(packed, { out: new Uint8Array(maxBytes + 1) });
  check(bytes.length <= maxBytes);
  // fflate skips the zlib trailer. Verify its Adler-32 to detect damaged links.
  let a = 1,
    b = 0;
  for (const byte of bytes) {
    a = (a + byte) % 65521;
    b = (b + a) % 65521;
  }
  check(
    new DataView(packed.buffer).getUint32(packed.length - 4) === b * 65536 + a,
  );
  return validate(parse(bytes));
}

const legacySpecies = [
  "rose",
  "sunflower",
  "lavender",
  "tulip",
  "lily",
  "hydrangea",
  "daisy",
  "cherry",
  "mixed",
];

/** V1 and V3 use uncompressed base64url JSON, with no version in the prefix. */
export function isLegacy(hash: string) {
  if (!hash.startsWith("#gift=") || hash.startsWith(prefix)) return false;
  try {
    const data = parse(unpack(hash.slice(6))) as Record<string, unknown>;
    return (
      (data.v === 1 || data.v === 3) &&
      Array.isArray(data.f) &&
      data.f.length >= 1 &&
      data.f.length <= 5 &&
      data.f.every((flower) => legacySpecies.includes(flower))
    );
  } catch {
    return false;
  }
}

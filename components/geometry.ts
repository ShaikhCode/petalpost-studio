import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Quaternion,
  Uint8BufferAttribute,
  Vector3,
} from "three";
import type { Gift } from "../lib/gift";

const { sin, cos, PI } = Math;
const tau = 2 * PI;
const up = new Vector3(0, 1, 0);

// Build one indexed mesh. The two surface coordinates run from 0 to 1.
// Shared edges within a patch preserve soft normals across every petal.
class Surface {
  positions: number[] = [];
  colors: number[] = [];
  indices: number[] = [];
  // Per-patch UV, surface class and seed. Four bytes per vertex allow
  // petals, lily spots, leaves and satin to share a single draw call.
  detail: number[] = [];
  kind = 0;

  patch(
    rows: number,
    cols: number,
    pigment: Color,
    sample: (t: number, u: number, point: Vector3) => number,
  ) {
    const p = new Vector3();
    const seed = (this.positions.length * 71) % 251;
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j <= cols; j++) {
        const light = sample(i / rows, j / cols, p);
        const n = this.positions.length / 3;
        this.positions.push(p.x, p.y, p.z);
        this.detail.push(
          Math.round((255 * j) / cols),
          Math.round((255 * i) / rows),
          this.kind,
          seed,
        );
        this.colors.push(
          pigment.r * light,
          pigment.g * light,
          pigment.b * light,
        );
        if (i && j) {
          const prev = n - cols - 1;
          this.indices.push(prev - 1, prev, n, n, n - 1, prev - 1);
        }
      }
    }
  }

  geometry() {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(this.positions, 3));
    g.setAttribute("color", new Float32BufferAttribute(this.colors, 3));
    g.setAttribute("botanical", new Uint8BufferAttribute(this.detail, 4));
    g.setIndex(this.indices);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
}

type Flower = Gift["flowers"][number];
const colors = {
  rose: "#c52750",
  peony: "#ffaebe",
  tulip: "#ff725b",
  daisy: "#fffbec",
};

function flower(
  mesh: Surface,
  type: Flower,
  base: Vector3,
  axis: Vector3,
  size: number,
  seed: number,
  low: boolean,
  tone: Gift["tone"],
) {
  const rotation = new Quaternion().setFromUnitVectors(up, axis.normalize());
  mesh.kind = 1;
  // Build the new blooms in local coordinates before tilting the whole head.
  const place = (p: Vector3, x: number, y: number, z: number) => {
    p.set(x, y, z).multiplyScalar(size).applyQuaternion(rotation).add(base);
  };
  if (type === "hydrangea") {
    // Distribute four-sepal florets on a domed head with a golden angle spiral.
    const count = low ? 37 : 65;
    for (let j = 0; j < count; j++) {
      const a = j * 2.39996 + seed * 0.12;
      const height = 1 - (1.18 * (j + 0.5)) / count;
      const radial = Math.sqrt(1 - height * height);
      const normal = new Vector3(radial * cos(a), height, radial * sin(a));
      const tilt = new Quaternion().setFromUnitVectors(up, normal);
      const center = normal
        .multiplyScalar(0.77 + 0.04 * sin(j * 3))
        .add(new Vector3(0, 0.14, 0));
      const color = new Color(
        ["#95b5f2", "#b0b3fc", "#7293e6", "#d3dafa"][j % 4],
      );
      mesh.kind = 0;
      mesh.patch(2, 4, new Color("#8a9b67"), (t, u, p) => {
        place(
          p,
          center.x * t + 0.014 * sin(tau * u),
          center.y * t,
          center.z * t + 0.014 * cos(tau * u),
        );
        return 0.45 + 0.35 * t;
      });
      mesh.kind = 1;
      for (let l = 0; l < 4; l++) {
        const angle = a + (l * PI) / 2;
        mesh.patch(low ? 4 : 7, 6, color, (t, u, p) => {
          const w = (u - 0.5) * 0.31 * Math.pow(sin(PI * t), 0.53);
          const length = (low ? 0.29 : 0.234) * t * (1 + 0.08 * sin(l + 3 * j));
          p.set(
            length * cos(angle) - w * sin(angle),
            0.085 * t + 0.024 * sin(7 * u + j) * t + 0.034 * (2 * u - 1) ** 2,
            length * sin(angle) + w * cos(angle),
          )
            .applyQuaternion(tilt)
            .add(center);
          place(p, p.x, p.y, p.z);
          return 0.48 + 0.65 * t + 0.14 * height - 0.09 * cos(12 * PI * u);
        });
      }
    }
    return;
  }
  if (type === "lily") {
    for (let i = 0; i < 6; i++) {
      const angle = (i * PI) / 3 + 0.13 * sin(i + seed) + seed * 0.27;
      mesh.kind = 2;
      mesh.patch(
        18,
        14,
        new Color(tone === "Peach" ? "#ffc6a4" : "#fff7ed"),
        (t, u, p) => {
          const v = 2 * u - 1;
          const width = (i % 2 ? 0.33 : 0.415) * v * Math.pow(sin(PI * t), 0.7);
          const r = 1.1 * t + 0.14 * sin(PI * t);
          const y =
            0.68 * sin(PI * t * 0.97) +
            0.11 * t +
            0.085 * v * v * sin(PI * t) +
            0.06 * sin(3 * angle + 1) * t +
            0.035 * sin(16 * t + i) * v;
          place(
            p,
            r * cos(angle) - width * sin(angle),
            y,
            r * sin(angle) + width * cos(angle),
          );
          const stripe = Math.exp(-5 * v * v) * sin(PI * t);
          return 0.76 + 0.33 * t - 0.27 * stripe + 0.045 * cos(28 * v);
        },
      );
      // Curved filaments terminating in rust-colored anthers.
      mesh.kind = 0;
      for (const tip of [false, true]) {
        mesh.patch(8, 6, new Color(tip ? "#ad4817" : "#b8bd55"), (t, u, p) => {
          const r = tip ? 0.26 + 0.14 * t : 0.26 * t * t;
          const w = tip ? 0.045 * sin(PI * t) : 0.013;
          const top = 0.95 + 0.09 * sin(i * 4);
          place(
            p,
            r * cos(angle) + w * cos(tau * u),
            tip ? top + 0.05 * t + w * sin(tau * u) : top * t,
            r * sin(angle) + w * sin(tau * u),
          );
          return 0.8 + 0.22 * t;
        });
      }
    }
    return;
  }
  const sun = type === "sunflower",
    purple = type === "anemone";
  const daisy = type === "daisy" || sun || purple,
    tulip = type === "tulip",
    peony = type === "peony";
  const layers = sun
    ? [24, 19]
    : purple
      ? [5, 4]
      : daisy
        ? [19, 16]
        : tulip
          ? [3, 3]
          : peony
            ? [9, 11, 12, 10, 8, 5]
            : [7, 6, 5, 5, 4, 3];
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  layers.forEach((count, layer) => {
    const k = layer / (layers.length - 1);
    const phase = random() * tau;
    for (let i = 0; i < count; i++) {
      const angle = phase + (tau * (i + random() * 0.12)) / count;
      const extent = 0.94 + 0.13 * random();
      const ruffle = random() * tau;
      const pigment = new Color(
        sun
          ? layer
            ? "#ffb109"
            : "#ffcf22"
          : purple
            ? "#9b4dd0"
            : tone === "Peach"
              ? {
                  rose: "#fe9079",
                  tulip: "#ffaa45",
                  peony: "#ffe1bc",
                  daisy: "#ffda87",
                }[type]
              : colors[type],
      ).offsetHSL((random() - 0.5) * 0.025, 0, 0.05 * random() - 0.08 * k);
      mesh.patch(
        low ? 8 : 13,
        daisy && !purple ? 6 : low ? 8 : 16,
        pigment,
        (t, u, p) => {
          const x = 2 * u - 1;
          const ripple =
            sin(x * 13 + ruffle + 2 * t) + 0.45 * sin(x * 22 + ruffle);
          const margin = Math.pow(t, 4);
          const edge = Math.pow(Math.abs(x), 3);
          const wave =
            ripple * margin * (peony ? 0.034 : daisy ? 0.008 : 0.014);
          // Petals wrap around the axis at the core, then fold back at the rim.
          const a =
            angle +
            x *
              (sun
                ? 0.149
                : purple
                  ? 0.88
                  : daisy
                    ? 0.21
                    : tulip
                      ? 1.23
                      : 5.2 / count) *
              (0.14 +
                0.86 *
                  Math.pow(
                    sin(PI * t * (daisy ? 0.996 : 0.86)),
                    sun ? 0.64 : 0.34,
                  )) +
            (daisy ? 0.04 : 0.44) * t;
          let r = (0.16 + 0.81 * t + 0.23 * sin(PI * t)) * (1 - 0.88 * k);
          let y = (0.64 + 0.47 * k) * t + 0.24 * sin(PI * t) + 0.09 * x * t;
          if (tulip) {
            r = (0.08 + 0.44 * t + 0.32 * sin(PI * t)) * (1 - 0.2 * k);
            y = 1.42 * t - 0.24 * edge * t + 0.044 * t * sin(ruffle + 5 * x);
          } else if (daisy) {
            r = sun
              ? 0.33 + t * (0.72 - 0.09 * k)
              : 0.1 + t * (0.92 - 0.12 * k);
            y =
              (sun ? 0.17 : purple ? 0.22 : 0.17) * sin(PI * t) +
              t *
                (0.13 * k +
                  0.075 * x * x +
                  0.1 * sin(angle * 5) +
                  0.068 * cos(ruffle)) +
              0.04 * sin(ruffle + x * 6) * t * (purple ? 1.5 : 0.55);
          } else {
            r +=
              (peony ? 0.044 : 0.021) * sin(8 * x + ruffle) * t +
              0.045 * edge * margin;
            y -= 0.18 * edge * t;
          }
          r += wave;
          p.set(r * cos(a), y + wave, r * sin(a))
            .multiplyScalar(size * extent)
            .applyQuaternion(rotation)
            .add(base);
          return (
            (0.25 + 0.81 * t) *
            (1 + 0.038 * sin(43 * x + 3 * t) + 0.07 * ripple)
          );
        },
      );
    }
  });
  if (tulip) {
    mesh.kind = 0;
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3;
      mesh.patch(10, 6, new Color("#eaaa37"), (t, u, p) => {
        const r = t < 0.7 ? 0.012 : 0.035 * sin(((t - 0.7) * PI) / 0.3);
        place(
          p,
          0.16 * t * cos(a) + r * cos(tau * u),
          0.94 * t,
          0.16 * t * sin(a) + r * sin(tau * u),
        );
        return t < 0.7 ? 1 : 0.53;
      });
    }
  }
  if (daisy || peony) {
    mesh.kind = 0;
    const count = sun ? (low ? 180 : 420) : low ? 42 : 89;
    const radius = sun ? 0.46 : purple ? 0.29 : 0.235;
    if (sun || purple)
      mesh.patch(10, 40, new Color(sun ? "#583014" : "#29162f"), (t, u, p) => {
        const d = radius * t;
        place(p, d * cos(tau * u), 0.245 - 0.42 * d * d, d * sin(tau * u));
        return 0.76 + 0.18 * t;
      });
    for (let i = 0; i < count; i++) {
      const a = 2.399963 * i + 0.018 * sin(i * 7 + seed),
        d = radius * Math.sqrt(i / count);
      mesh.patch(
        3,
        5,
        new Color(
          sun
            ? d > 0.39
              ? "#c8710d"
              : i % 3
                ? "#663310"
                : "#38200c"
            : purple
              ? d > 0.22
                ? "#8372bd"
                : "#2d1939"
              : i % 3
                ? "#eba224"
                : "#ffce4a",
        ),
        (t, u, p) => {
          const r = (sun && !low ? 0.024 : 0.04) * sin(t * PI);
          p.set(
            d * cos(a) + r * cos(tau * u),
            sun || purple
              ? 0.22 - 0.42 * d * d + (0.08 + 0.025 * sin(i * 31)) * t
              : (peony ? 1.02 : 0.19) - d * d + 0.1 * t,
            d * sin(a) + r * sin(tau * u),
          )
            .multiplyScalar(size)
            .applyQuaternion(rotation)
            .add(base);
          return (0.5 + t) * (1 + 0.26 * sin(7 * i));
        },
      );
    }
  }
}

// Heights and depths keep the front row below the back row.
const slots = [
  [[0, 0.52, 0]],
  [
    [-0.49, 0.71, -0.1],
    [0.46, 0.43, 0.16],
  ],
  [
    [-0.6, 0.56, 0.1],
    [0.13, 1.04, -0.42],
    [0.54, 0.23, 0.42],
  ],
  [
    [-0.74, 0.53, 0.1],
    [-0.14, 1.12, -0.38],
    [0.72, 0.67, -0.05],
    [0.04, 0.21, 0.55],
  ],
  [
    [-0.87, 0.6, 0.04],
    [-0.32, 1.1, -0.55],
    [0.54, 0.98, -0.41],
    [0.76, 0.18, 0.44],
    [-0.33, 0.26, 0.64],
  ],
  [
    [-0.91, 0.56, 0],
    [-0.4, 1.16, -0.52],
    [0.48, 1.02, -0.5],
    [0.97, 0.35, 0.11],
    [0.32, 0.1, 0.76],
    [-0.6, 0.18, 0.65],
  ],
  [
    [-0.96, 0.54, 0.05],
    [-0.53, 1.1, -0.58],
    [0.39, 1.09, -0.58],
    [0.97, 0.47, 0.04],
    [0.5, 0.08, 0.79],
    [-0.48, 0.15, 0.73],
    [0.04, 0.68, 0.22],
  ],
];

export function bouquet(
  gift: Pick<Gift, "flowers" | "tone" | "wrap" | "ribbon">,
  low: boolean,
) {
  const mesh = new Surface();
  const n = gift.flowers.length;
  const size = [0.87, 0.74, 0.68, 0.63, 0.59, 0.55, 0.52][n - 1];
  gift.flowers.forEach((type, i) => {
    const [x, y, z] = slots[n - 1][i];
    const base = new Vector3(x, y, z);
    const axis = new Vector3(
      x * 0.68 + 0.11 * sin(5 * i + 3),
      0.85 + 0.28 * y,
      0.82 + 0.71 * z,
    );
    if (type === "sunflower" || type === "anemone") axis.z += 1.15;
    if (type === "lily" || type === "daisy") axis.z += 0.58;
    flower(mesh, type, base, axis, size, i * 187 + 459, low, gift.tone);
    mesh.kind = 0;
    const stem = (t: number, p: Vector3) => {
      const k = (t + 1.12) / (y + 1.12);
      return p.set(
        x * k + 0.048 * sin(i * 4) * (1 - k) + 0.085 * sin(k * PI) * cos(4 * i),
        t,
        z * k + 0.05 * cos(i * 4) * (1 - k),
      );
    };
    mesh.patch(10, 9, new Color("#597438"), (t, u, p) => {
      stem((-2 + i * 0.046) * (1 - t) + (y + 0.12) * t, p);
      p.x += 0.032 * sin(tau * u);
      p.z += 0.032 * cos(tau * u);
      return 0.84 + 0.18 * sin(tau * u * 4);
    });
    mesh.kind = 3;
    for (let j = 0; j < (n < 3 ? 5 : 4); j++) {
      const inward = n >= 3 && j === 3;
      const a =
        Math.atan2(z, x) + (n < 3 ? j * 2.4 : inward ? PI : (j - 1) * 0.87);
      // Front-row leaves should spread below the flower faces.
      const front = z > 0.02 || n === 1;
      const root = stem(
        Math.min(-0.64 + 0.32 * j, y - (front ? 0.71 : 0.43)),
        new Vector3(),
      );
      mesh.patch(
        16,
        12,
        new Color(j === 0 ? "#587441" : "#3e6639"),
        (t, u, p) => {
          const v = 2 * u - 1;
          const span =
            sin(PI * t) * (0.21 + 0.016 * sin(55 * t) + 0.042 * sin(j + i));
          const d = t * (n < 3 ? 1.08 : 0.86) * (1 + 0.09 * cos(7 * i + j));
          p.set(
            d * cos(a) - span * v * sin(a),
            t * (front ? 0.28 + 0.11 * cos(a) : 0.61 + 0.3 * cos(a)) +
              (front ? 0.19 : 0.29) * sin(PI * t) +
              span * (0.4 * Math.abs(v) + 0.47 * v + 0.28 * v * sin(6 * t + j)),
            d * sin(a) + span * v * cos(a),
          ).add(root);
          return v === 0
            ? 1.08
            : 0.7 + 0.38 * t + 0.11 * sin(39 * t - 7 * Math.abs(v));
        },
      );
    }
  });
  mesh.kind = 0;
  const paper = new Color(gift.wrap === "Ivory" ? "#f8edd8" : "#c89a67");
  if (gift.wrap !== "None") {
    for (let i = 0; i < 3; i++) {
      mesh.patch(12, 48, paper, (t, u, p) => {
        const a = (tau * i) / 3 + 2.8 * u - t * 0.64;
        const r = 0.165 + 0.72 * t + 0.048 * sin(9 * a + i) + 0.018 * i;
        p.set(
          r * cos(a),
          -1.33 + t * (1.18 + 0.26 * sin(PI * u) - 0.35 * sin(a)),
          r * sin(a),
        );
        return 0.77 + 0.19 * t + 0.06 * cos(9 * a);
      });
    }
  }
  mesh.kind = 4;
  const silk = new Color(
    { Wine: "#912440", Sage: "#7c9262", Gold: "#d8a04e" }[gift.ribbon],
  );
  const waist = gift.wrap === "None" ? 0.15 : 0.36;
  mesh.patch(12, 20, silk, (t, u, p) => {
    const radius = 0.12 * Math.pow(sin(PI * t), 0.44);
    p.set(
      radius * cos(tau * u),
      -1.23 + 0.22 * t,
      waist + 0.18 + radius * sin(tau * u),
    );
    return 0.83 + 0.14 * cos(tau * u * 4 + t);
  });
  mesh.patch(4, 36, silk, (t, u, p) => {
    const r = waist + t * 0.046;
    p.set(r * cos(tau * u), -1.2 + 0.15 * t, r * sin(tau * u));
    return 0.93 + 0.12 * cos(t * tau);
  });
  for (const side of [-1, 1]) {
    mesh.patch(32, 5, silk, (t, u, p) => {
      p.set(
        side * 0.61 * sin(PI * t),
        -1.12 + 0.13 * sin(tau * t) + 0.15 * sin(PI * t) + 0.16 * (u - 0.5),
        waist + 0.045 + 0.13 * cos(tau * t) + 0.09 * u,
      );
      return 0.94 + 0.23 * sin(PI * u);
    });
    mesh.patch(16, 4, silk, (t, u, p) => {
      p.set(
        side * (0.4 * t + 0.06 * sin(6 * t) + 0.13 * (u - 0.5)),
        -1.08 - t * (0.76 + 0.08 * side + 0.08 * u),
        waist + 0.18 + 0.06 * sin(8 * t + u),
      );
      return 0.88 + 0.22 * cos(t * 8);
    });
  }
  return mesh.geometry();
}

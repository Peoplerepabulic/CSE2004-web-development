import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { SpeciesId } from "../types";
import { getSpecies } from "../plants";
import { botanicalSurface } from "./BotanicalSurface";

interface BotanicalPlantProps {
  species: SpeciesId;
  month: number;
  seed: number;
}

type Point = [number, number, number];

/** All the little botanical parts share one vertex-coloured, matte mesh. */
class BotanicalMesh {
  positions: number[] = [];
  normals: number[] = [];
  colors: number[] = [];
  uvs: number[] = [];

  add(
    geometry: THREE.BufferGeometry,
    color: string,
    matrix?: THREE.Matrix4,
    variation = 0.05,
  ) {
    const part = geometry.index ? geometry.toNonIndexed() : geometry;
    if (matrix) part.applyMatrix4(matrix);
    if (!part.getAttribute("normal")) part.computeVertexNormals();
    const positions = part.getAttribute("position");
    const normals = part.getAttribute("normal");
    const uv = part.getAttribute("uv");
    const surface = geometry.userData.botanicalSurface;
    const slot = surface === "leaf" ? 0 : surface === "petal" ? 1 : 2;
    const base = new THREE.Color(color);
    for (let i = 0; i < positions.count; i++) {
      this.positions.push(
        positions.getX(i),
        positions.getY(i),
        positions.getZ(i),
      );
      this.normals.push(normals.getX(i), normals.getY(i), normals.getZ(i));
      const u = uv ? THREE.MathUtils.clamp(uv.getX(i), 0, 1) : 0.5;
      const v = uv ? THREE.MathUtils.clamp(uv.getY(i), 0, 1) : 0.5;
      this.uvs.push((slot + 0.04 + u * 0.92) / 4, 0.02 + v * 0.96);
      // Continuous variation avoids a different flat colour on every triangle.
      const wash =
        1 +
        Math.sin(positions.getX(i) * 31 + positions.getZ(i) * 27) *
          Math.cos(positions.getY(i) * 19) *
          variation;
      this.colors.push(base.r * wash, base.g * wash, base.b * wash);
    }
    part.dispose();
    if (part !== geometry) geometry.dispose();
  }

  finish() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(this.positions, 3),
    );
    geometry.setAttribute(
      "normal",
      new THREE.Float32BufferAttribute(this.normals, 3),
    );
    geometry.setAttribute(
      "color",
      new THREE.Float32BufferAttribute(this.colors, 3),
    );
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(this.uvs, 2));
    geometry.computeBoundingSphere();
    return geometry;
  }
}

function randomFrom(seed: number) {
  let state = seed >>> 0 || 173;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function transform(
  position: THREE.Vector3,
  rotation = new THREE.Quaternion(),
  scale = new THREE.Vector3(1, 1, 1),
) {
  return new THREE.Matrix4().compose(position, rotation, scale);
}

function tube(
  builder: BotanicalMesh,
  points: THREE.Vector3[],
  radius: number,
  color: string,
  segments = 7,
) {
  const curve = new THREE.CatmullRomCurve3(points);
  builder.add(
    new THREE.TubeGeometry(curve, segments, radius, 5, false),
    color,
    undefined,
    0.035,
  );
}

function ribbon(
  rows: number,
  width: (t: number) => number,
  center: (t: number) => Point,
  crease: number,
  surface: "leaf" | "petal" = "petal",
) {
  const positions: number[] = [];
  const indices: number[] = [];
  const uv: number[] = [];
  for (let row = 0; row <= rows; row++) {
    const t = row / rows;
    const middle = center(t);
    for (let column = 0; column < 3; column++) {
      const side = column - 1;
      positions.push(
        middle[0] +
          side * width(t) * (1 + Math.sin(t * 17 + side * 1.7) * 0.055),
        middle[1] - Math.abs(side) * crease * Math.sin(Math.PI * t),
        middle[2],
      );
      uv.push(column / 2, t);
    }
  }
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < 2; column++) {
      const a = row * 3 + column;
      indices.push(a, a + 3, a + 1, a + 1, a + 3, a + 4);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.userData.botanicalSurface = surface;
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function leaf(
  builder: BotanicalMesh,
  position: THREE.Vector3,
  angle: number,
  length: number,
  width: number,
  color: string,
  serrated: boolean,
  lift = 0.06,
) {
  const rotation = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 1, 0),
    angle,
  );
  const shape = ribbon(
    8,
    (t) =>
      Math.pow(Math.sin(Math.PI * t), 0.85) *
      width *
      (serrated ? 1 + Math.cos(t * Math.PI * 8) * 0.11 : 1),
    (t) => [
      Math.sin(t * Math.PI) * length * 0.035,
      lift * t + Math.sin(Math.PI * t) * 0.035,
      length * t,
    ],
    0.014,
    "leaf",
  );
  builder.add(shape, color, transform(position, rotation), 0.055);
  const tip = new THREE.Vector3(0, lift, length * 0.88)
    .applyQuaternion(rotation)
    .add(position);
  const mid = new THREE.Vector3(0, lift * 0.5 + 0.035, length * 0.45)
    .applyQuaternion(rotation)
    .add(position);
  tube(builder, [position, mid, tip], 0.0018, "#94a46a", 3);
}

function coneflower(
  builder: BotanicalMesh,
  top: THREE.Vector3,
  random: () => number,
  bloom: boolean,
  seedhead: boolean,
) {
  const coneColor = seedhead ? "#70573c" : bloom ? "#a26734" : "#6b7a40";
  const points = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.062, 0),
    new THREE.Vector2(0.076, 0.029),
    new THREE.Vector2(0.065, 0.064),
    new THREE.Vector2(0.04, 0.099),
    new THREE.Vector2(0.009, 0.118),
    new THREE.Vector2(0, 0.12),
  ];
  const size = bloom || seedhead ? 1 : 0.53;
  builder.add(
    new THREE.LatheGeometry(points, 14),
    coneColor,
    transform(top, undefined, new THREE.Vector3(size, size, size)),
    0.08,
  );
  const petalColors = ["#ce7397", "#d98bac", "#c97699", "#e4a0b5", "#bd668d"];
  if (bloom) {
    for (let p = 0; p < 13; p++) {
      const angle = (p / 13) * Math.PI * 2 + (random() - 0.5) * 0.1;
      const length = 0.155 + random() * 0.037;
      const petal = ribbon(
        7,
        (t) =>
          Math.pow(Math.sin(Math.PI * t), 0.65) * (0.027 + random() * 0.004),
        (t) => [
          Math.sin(t * Math.PI) * 0.006,
          0.016 - Math.pow(t, 1.35) * (0.095 + length * 0.15),
          0.043 + length * t,
        ],
        0.009,
      );
      const quaternion = new THREE.Quaternion().setFromAxisAngle(
        new THREE.Vector3(0, 1, 0),
        angle,
      );
      builder.add(
        petal,
        petalColors[p % petalColors.length],
        transform(top, quaternion),
        0.035,
      );
    }
  }
  if (bloom || seedhead) {
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < 45; i++) {
      const phi = i * 2.399963;
      const t = (i + 0.5) / 45;
      const y = 0.014 + t * 0.101;
      const r = 0.075 * Math.sqrt(1 - Math.pow(t, 1.8));
      const normal = new THREE.Vector3(
        Math.cos(phi) * 0.7,
        0.5 + t,
        Math.sin(phi) * 0.7,
      ).normalize();
      const at = top
        .clone()
        .add(new THREE.Vector3(Math.cos(phi) * r, y, Math.sin(phi) * r));
      const quaternion = new THREE.Quaternion().setFromUnitVectors(up, normal);
      builder.add(
        new THREE.ConeGeometry(0.0049, 0.017, 4),
        seedhead ? "#8b714c" : i % 3 === 0 ? "#d8a04e" : "#b77935",
        transform(at, quaternion),
      );
    }
  }
  // The little green collar remains visible beneath the reflexed petals.
  for (let i = 0; i < 5; i++)
    leaf(
      builder,
      top.clone().add(new THREE.Vector3(0, -0.012, 0)),
      i * Math.PI * 0.4,
      0.08 * size,
      0.012 * size,
      "#708454",
      false,
      -0.035,
    );
}

function bergamot(
  builder: BotanicalMesh,
  top: THREE.Vector3,
  random: () => number,
  bloom: boolean,
  seedhead: boolean,
) {
  const base = new THREE.SphereGeometry(bloom ? 0.059 : 0.042, 9, 6);
  builder.add(
    base,
    seedhead ? "#826d55" : "#778957",
    transform(top, undefined, new THREE.Vector3(1, 0.65, 1)),
    0.075,
  );
  for (let i = 0; i < 7; i++) {
    leaf(
      builder,
      top.clone().add(new THREE.Vector3(0, -0.024, 0)),
      (i * Math.PI * 2) / 7,
      0.095,
      0.021,
      bloom ? "#8c8c71" : "#78844e",
      true,
      -0.03,
    );
  }
  const colors = ["#a589b9", "#b19ac6", "#c0a7cc", "#9980b0", "#c2acd5"];
  for (let i = 0; i < (bloom ? 36 : seedhead ? 15 : 9); i++) {
    const theta = i * 2.399963;
    const distribution = Math.sqrt((i + 0.5) / 36);
    const radius = distribution * (bloom ? 0.077 : 0.035);
    const x = Math.cos(theta) * radius;
    const z = Math.sin(theta) * radius;
    const start = top.clone().add(new THREE.Vector3(x * 0.5, 0.01, z * 0.5));
    const height = bloom
      ? 0.08 + (1 - distribution) * 0.048 + random() * 0.025
      : 0.032;
    const middle = top
      .clone()
      .add(new THREE.Vector3(x * 0.86, height * 0.53, z * 0.86));
    const end = top.clone().add(new THREE.Vector3(x * 1.2, height, z * 1.2));
    tube(
      builder,
      [start, middle, end],
      bloom ? 0.0055 : 0.0035,
      bloom ? colors[i % colors.length] : seedhead ? "#a08b6b" : "#859561",
      4,
    );
    if (bloom) {
      // Split lips at the end of each tubular floret, rather than a fuzzy sphere.
      for (let lip = 0; lip < 2; lip++) {
        const quaternion = new THREE.Quaternion().setFromAxisAngle(
          new THREE.Vector3(0, 1, 0),
          theta + lip * Math.PI,
        );
        const petal = ribbon(
          3,
          (t) => Math.sin(Math.PI * t) * 0.0055,
          (t) => [0, t * 0.012 - t * t * 0.008, t * 0.019],
          0.002,
        );
        builder.add(
          petal,
          colors[(i + 2) % colors.length],
          transform(end, quaternion),
          0.03,
        );
      }
    }
  }
}

function milkweed(
  builder: BotanicalMesh,
  top: THREE.Vector3,
  random: () => number,
  bloom: boolean,
  seedhead: boolean,
) {
  if (seedhead) {
    for (let i = 0; i < 2; i++) {
      const pod = new THREE.LatheGeometry(
        [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.02, 0.025),
          new THREE.Vector2(0.03, 0.09),
          new THREE.Vector2(0.022, 0.155),
          new THREE.Vector2(0, 0.21),
        ],
        7,
      );
      const rotation = new THREE.Quaternion().setFromAxisAngle(
        new THREE.Vector3(0, 0, 1),
        i === 0 ? -0.52 : 0.64,
      );
      builder.add(
        pod,
        "#9e9b62",
        transform(
          top.clone().add(new THREE.Vector3((i - 0.5) * 0.035, -0.04, 0)),
          rotation,
        ),
        0.07,
      );
    }
    return;
  }
  const colors = ["#ed943b", "#dc7930", "#e9a443", "#db8230", "#efaa48"];
  for (let i = 0; i < (bloom ? 19 : 8); i++) {
    const theta = i * 2.399963;
    const spread = Math.sqrt((i + 0.5) / 19);
    const at = top
      .clone()
      .add(
        new THREE.Vector3(
          Math.cos(theta) * spread * 0.1,
          0.038 + Math.sqrt(1 - spread * spread) * 0.069,
          Math.sin(theta) * spread * 0.1,
        ),
      );
    tube(builder, [top, at.clone().lerp(top, 0.35), at], 0.0022, "#71834c", 2);
    if (!bloom) {
      builder.add(
        new THREE.IcosahedronGeometry(0.012, 0),
        "#88984e",
        transform(at),
      );
      continue;
    }
    for (let p = 0; p < 5; p++) {
      const angle = p * Math.PI * 0.4 + theta;
      const quaternion = new THREE.Quaternion().setFromAxisAngle(
        new THREE.Vector3(0, 1, 0),
        angle,
      );
      const petal = ribbon(
        4,
        (t) => Math.sin(Math.PI * t) * 0.008,
        (t) => [0, 0.002 - 0.013 * t * t, 0.003 + 0.023 * t],
        0.002,
      );
      builder.add(
        petal,
        colors[(i + p) % colors.length],
        transform(at, quaternion),
        0.04,
      );
      const hoodAt = at
        .clone()
        .add(
          new THREE.Vector3(
            Math.sin(angle) * 0.007,
            0.011,
            Math.cos(angle) * 0.007,
          ),
        );
      builder.add(
        new THREE.ConeGeometry(0.0048, 0.018 + random() * 0.003, 5),
        "#f4c05d",
        transform(hoodAt),
        0.025,
      );
    }
  }
}

function trifoliateLeaf(
  builder: BotanicalMesh,
  origin: THREE.Vector3,
  angle: number,
  size: number,
  color: string,
) {
  const rotate = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 1, 0),
    angle,
  );
  const branch = new THREE.Vector3(0, size * 0.3, size * 0.62)
    .applyQuaternion(rotate)
    .add(origin);
  tube(
    builder,
    [origin, origin.clone().lerp(branch, 0.6), branch],
    0.0025,
    "#718964",
    3,
  );
  for (let lobe = -1; lobe <= 1; lobe++) {
    const direction = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(0, 1, 0),
      angle + lobe * 0.92,
    );
    const length = size * (lobe === 0 ? 0.83 : 0.68);
    // Broad, scalloped leaflets form a three-part fan, unlike the lance leaves
    // on the summer flowers. The folded surface carries the shared vein map.
    const shape = ribbon(
      9,
      (t) =>
        Math.pow(Math.sin(Math.PI * t), 0.6) *
        size *
        0.36 *
        (1 + Math.sin(t * Math.PI * 6) * 0.24),
      (t) => [0, Math.sin(t * Math.PI) * size * 0.18, length * t],
      size * 0.055,
      "leaf",
    );
    builder.add(shape, color, transform(branch, direction), 0.045);
  }
}

function columbineBell(
  builder: BotanicalMesh,
  at: THREE.Vector3,
  angle: number,
) {
  const up = new THREE.Vector3(0, 1, 0);
  for (let part = 0; part < 5; part++) {
    const theta = angle + part * Math.PI * 0.4;
    const rotation = new THREE.Quaternion().setFromAxisAngle(up, theta);
    const radial = (radius: number, height: number) =>
      new THREE.Vector3(
        Math.sin(theta) * radius,
        height,
        Math.cos(theta) * radius,
      ).add(at);
    // The five long, backward-pointing nectar spurs are real curved geometry.
    tube(
      builder,
      [radial(0.027, -0.016), radial(0.043, 0.037), radial(0.031, 0.105)],
      0.0068,
      part % 2 ? "#bf5247" : "#d8624c",
      5,
    );
    builder.add(
      ribbon(
        5,
        (t) => Math.sin(Math.PI * t) * 0.022,
        (t) => [0, 0.005 - t * 0.057 + t * t * 0.024, 0.012 + t * 0.075],
        0.005,
      ),
      part % 2 ? "#d86650" : "#c45145",
      transform(at, rotation),
      0.035,
    );
    builder.add(
      ribbon(
        6,
        (t) => Math.pow(Math.sin(Math.PI * t), 0.65) * 0.017,
        (t) => [
          0,
          -0.009 - t * 0.077,
          0.015 + Math.sin(t * Math.PI * 0.7) * 0.022,
        ],
        0.004,
      ),
      part % 2 ? "#edc269" : "#e5aa50",
      transform(at, rotation),
      0.025,
    );
    for (let filament = 0; filament < 2; filament++) {
      const origin = radial(0.009 + filament * 0.007, -0.026);
      const tip = radial(0.016 + filament * 0.005, -0.11 - filament * 0.008);
      tube(
        builder,
        [origin, origin.clone().lerp(tip, 0.5), tip],
        0.0018,
        "#e7ca83",
        2,
      );
      builder.add(
        new THREE.IcosahedronGeometry(0.004, 0),
        "#e9b84f",
        transform(tip),
      );
    }
  }
}

function makeColumbine(month: number, seed: number, bloom: boolean) {
  const builder = new BotanicalMesh();
  const dormant = month <= 2 || month >= 11;
  const spring = month === 3;
  const autumn = month >= 9;
  const heightScale = spring ? 0.52 : 1;
  const leafColors = autumn
    ? ["#9c8b61", "#948c63", "#7c8c60"]
    : ["#6f987d", "#82a58c", "#648d72"];
  for (let stem = 0; stem < 3; stem++) {
    const rng = randomFrom(seed ^ Math.imul(stem + 1, 0x9e3779b9));
    const angle = stem * 2.399963 + rng() * 0.3;
    const height = (0.68 + rng() * 0.16) * heightScale;
    const root = new THREE.Vector3(
      Math.sin(angle) * 0.026,
      0.008,
      Math.cos(angle) * 0.026,
    );
    const top = new THREE.Vector3(
      Math.sin(angle) * 0.1,
      height,
      Math.cos(angle) * 0.1,
    );
    tube(
      builder,
      [root, root.clone().lerp(top, 0.45), top],
      0.0045,
      dormant ? "#a29272" : "#7e8c65",
      7,
    );
    if (!dormant) {
      for (let i = 0; i < 3; i++)
        trifoliateLeaf(
          builder,
          root.clone().lerp(top, 0.12 + i * 0.19),
          angle + i * 2.3,
          (0.18 - i * 0.025) * (spring ? 0.8 : 1),
          leafColors[(stem + i) % 3],
        );
    }
    if (spring) continue;
    for (let flower = 0; flower < 2; flower++) {
      const direction = angle + (flower ? 1.7 : -0.35);
      const joint = root.clone().lerp(top, flower ? 0.71 : 0.92);
      const end = top
        .clone()
        .add(
          new THREE.Vector3(
            Math.sin(direction) * 0.12,
            flower ? -0.12 : 0.015,
            Math.cos(direction) * 0.12,
          ),
        );
      const arch = joint
        .clone()
        .lerp(end, 0.62)
        .add(new THREE.Vector3(0, 0.11, 0));
      tube(
        builder,
        [joint, arch, end],
        0.0033,
        dormant ? "#a29272" : "#8b9670",
        6,
      );
      if (bloom) columbineBell(builder, end, direction);
      else if (month >= 6 || dormant) {
        // Upright dry follicles persist after the red/yellow flowers have gone.
        for (let pod = 0; pod < 5; pod++) {
          const theta = pod * Math.PI * 0.4;
          const at = end
            .clone()
            .add(
              new THREE.Vector3(
                Math.sin(theta) * 0.015,
                0.028,
                Math.cos(theta) * 0.015,
              ),
            );
          builder.add(
            new THREE.ConeGeometry(0.008, 0.07, 5),
            dormant ? "#a89979" : "#9a9c68",
            transform(at),
          );
        }
      }
    }
  }
  if (!dormant) {
    for (let leafIndex = 0; leafIndex < 5; leafIndex++)
      trifoliateLeaf(
        builder,
        new THREE.Vector3(0, 0.025, 0),
        leafIndex * Math.PI * 0.4,
        spring ? 0.18 : 0.23,
        leafColors[leafIndex % 3],
      );
  }
  return builder.finish();
}

function asterFlower(
  builder: BotanicalMesh,
  top: THREE.Vector3,
  angle: number,
  bloom: boolean,
  seedhead: boolean,
) {
  if (bloom) {
    for (let petal = 0; petal < 19; petal++) {
      const rotation = new THREE.Quaternion().setFromAxisAngle(
        new THREE.Vector3(0, 1, 0),
        angle + (petal * Math.PI * 2) / 19,
      );
      builder.add(
        ribbon(
          4,
          (t) => Math.pow(Math.sin(Math.PI * t), 0.65) * 0.008,
          (t) => [
            0,
            Math.sin(t * Math.PI) * 0.013 - t * 0.008,
            0.016 + t * 0.081,
          ],
          0.0025,
        ),
        petal % 3 === 0 ? "#b69ed0" : petal % 2 ? "#9273bd" : "#a183c8",
        transform(top, rotation),
        0.03,
      );
    }
    builder.add(
      new THREE.CylinderGeometry(0.024, 0.028, 0.016, 12),
      "#d5ad45",
      transform(top.clone().add(new THREE.Vector3(0, 0.01, 0))),
    );
    for (let disc = 0; disc < 8; disc++) {
      const theta = disc * 2.399963;
      const r = Math.sqrt(disc / 8) * 0.018;
      builder.add(
        new THREE.ConeGeometry(0.003, 0.009, 4),
        "#e4c568",
        transform(
          top
            .clone()
            .add(
              new THREE.Vector3(
                Math.sin(theta) * r,
                0.022,
                Math.cos(theta) * r,
              ),
            ),
        ),
      );
    }
  } else if (seedhead) {
    // Open pale pappus rather than a coloured flower outside the bloom period.
    for (let ray = 0; ray < 10; ray++) {
      const rotation = new THREE.Quaternion().setFromAxisAngle(
        new THREE.Vector3(0, 1, 0),
        ray * Math.PI * 0.2,
      );
      builder.add(
        ribbon(
          2,
          (t) => (1 - t) * 0.0025,
          (t) => [0, t * 0.031, t * 0.042],
          0,
          "leaf",
        ),
        "#b8b39a",
        transform(top, rotation),
      );
    }
  } else {
    builder.add(
      new THREE.IcosahedronGeometry(0.019, 1),
      "#81956b",
      transform(top, undefined, new THREE.Vector3(0.8, 1.2, 0.8)),
    );
  }
}

function makeAster(month: number, seed: number, bloom: boolean) {
  const builder = new BotanicalMesh();
  const dormant = month <= 3 || month === 12;
  const autumn = month >= 10;
  const growth =
    month === 4 ? 0.35 : month === 5 ? 0.58 : month === 6 ? 0.79 : 1;
  const foliage = autumn
    ? ["#929168", "#a39569", "#8b8860"]
    : ["#6f895c", "#82956b", "#648454"];
  for (let stem = 0; stem < 4; stem++) {
    const rng = randomFrom(seed ^ Math.imul(stem + 1, 0x9e3779b9));
    const angle = stem * 2.399963 + rng() * 0.35;
    const height = (0.78 + rng() * 0.24) * growth;
    const root = new THREE.Vector3(
      Math.sin(angle) * 0.035,
      0.008,
      Math.cos(angle) * 0.035,
    );
    const top = new THREE.Vector3(
      Math.sin(angle) * 0.14,
      height,
      Math.cos(angle) * 0.14,
    );
    tube(
      builder,
      [root, root.clone().lerp(top, 0.5), top],
      0.0055,
      dormant ? "#98896e" : "#77845d",
      7,
    );
    if (!dormant) {
      for (let index = 0; index < 8; index++) {
        const t = 0.12 + index * 0.09;
        leaf(
          builder,
          root.clone().lerp(top, t),
          angle + index * 2.4,
          (0.18 - t * 0.065) * growth,
          0.022,
          foliage[(stem + index) % 3],
          false,
          0.025,
        );
      }
    }
    for (let branch = 0; branch < 3; branch++) {
      const direction = angle + (branch - 1) * 1.8;
      const origin = root.clone().lerp(top, 0.59 + branch * 0.12);
      const end = top
        .clone()
        .add(
          new THREE.Vector3(
            Math.sin(direction) * 0.17 * growth,
            (branch - 1) * 0.07 * growth,
            Math.cos(direction) * 0.17 * growth,
          ),
        );
      tube(
        builder,
        [origin, origin.clone().lerp(end, 0.6), end],
        0.003,
        dormant ? "#a19276" : "#80936c",
        4,
      );
      if (month >= 7 || dormant)
        asterFlower(builder, end, direction, bloom, autumn || dormant);
    }
  }
  return builder.finish();
}

function makeBluestem(month: number, seed: number, bloom: boolean) {
  const builder = new BotanicalMesh();
  const cold = month <= 3 || month >= 10;
  const bronze = month >= 9 || month <= 3;
  const seedhead = month >= 9 || month <= 2;
  const growth =
    month === 4 ? 0.43 : month === 5 ? 0.68 : month === 6 ? 0.87 : 1;
  const colors = cold
    ? ["#b49b70", "#a98863", "#c2af84", "#936c53"]
    : bronze
      ? ["#a28460", "#ac8c63", "#8d9974", "#bb956b"]
      : ["#6c9290", "#79a09a", "#65897d", "#8aa495"];
  for (let blade = 0; blade < 43; blade++) {
    const rng = randomFrom(seed ^ Math.imul(blade + 1, 0x9e3779b9));
    const angle = blade * 2.399963;
    const height = (0.3 + rng() * 0.63) * growth;
    const lean = (0.11 + rng() * 0.19) * growth;
    const radius = rng() * 0.08;
    const root = new THREE.Vector3(
      Math.sin(angle) * radius,
      0.006,
      Math.cos(angle) * radius,
    );
    const rotation = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(0, 1, 0),
      angle,
    );
    const width = 0.007 + rng() * 0.006;
    builder.add(
      ribbon(
        7,
        (t) => width * Math.pow(1 - t, 0.75),
        (t) => [
          Math.sin(t * Math.PI) * 0.012,
          height * (t - Math.pow(t, 4) * 0.12),
          lean * t * t,
        ],
        0.006,
        "leaf",
      ),
      colors[blade % colors.length],
      transform(root, rotation),
      0.045,
    );
  }
  for (let culm = 0; culm < 7; culm++) {
    const rng = randomFrom(seed ^ Math.imul(culm + 61, 0x9e3779b9));
    const angle = culm * 2.399963;
    const height = (0.88 + rng() * 0.24) * growth;
    const top = new THREE.Vector3(
      Math.sin(angle) * 0.19,
      height,
      Math.cos(angle) * 0.19,
    );
    const origin = new THREE.Vector3(
      Math.sin(angle) * 0.025,
      0.008,
      Math.cos(angle) * 0.025,
    );
    tube(
      builder,
      [origin, origin.clone().lerp(top, 0.58), top],
      0.0035,
      bronze ? "#ad8762" : "#84988a",
      6,
    );
    // Inconspicuous August inflorescences become silver-haired seeds in fall
    // and winter. Spring/early summer have blades and bare developing culms.
    if (!bloom && !seedhead) continue;
    for (let node = 0; node < 4; node++) {
      const at = origin.clone().lerp(top, 0.66 + node * 0.1);
      const direction = angle + (node % 2 ? 0.85 : -0.85);
      const end = at
        .clone()
        .add(
          new THREE.Vector3(
            Math.sin(direction) * 0.044,
            0.095,
            Math.cos(direction) * 0.044,
          ),
        );
      tube(
        builder,
        [at, at.clone().lerp(end, 0.5), end],
        0.002,
        bronze ? "#ba9b73" : "#9f896e",
        2,
      );
      if (bloom) {
        for (let floret = 0; floret < 3; floret++) {
          const point = at.clone().lerp(end, 0.3 + floret * 0.28);
          builder.add(
            new THREE.ConeGeometry(0.005, 0.023, 4),
            "#b89aa4",
            transform(point),
          );
        }
      } else {
        for (let hair = 0; hair < 5; hair++) {
          const rotation = new THREE.Quaternion().setFromAxisAngle(
            new THREE.Vector3(0, 1, 0),
            direction + hair * 1.25,
          );
          builder.add(
            ribbon(
              3,
              (t) => Math.sin(Math.PI * t) * 0.0025,
              (t) => [0, t * 0.063, t * 0.025],
              0,
              "leaf",
            ),
            hair % 2 ? "#d6d2b9" : "#c3c2ac",
            transform(at.clone().lerp(end, 0.4), rotation),
          );
        }
      }
    }
  }
  return builder.finish();
}

export function createBotanicalGeometry(
  species: SpeciesId,
  month: number,
  seed: number,
) {
  const months = getSpecies(species).bloom;
  const bloom = months.includes(month);
  if (species === "columbine") return makeColumbine(month, seed, bloom);
  if (species === "aster") return makeAster(month, seed, bloom);
  if (species === "bluestem") return makeBluestem(month, seed, bloom);
  const builder = new BotanicalMesh();
  const random = randomFrom(seed);
  const dormant = month <= 3 || month === 12;
  const seedhead = month > Math.max(...months) || dormant;
  const autumn = month >= 10;
  const stemColor = dormant ? "#a2906d" : autumn ? "#8e8b57" : "#70894e";
  const foliage = autumn
    ? ["#929360", "#88945d", "#a3a16d"]
    : ["#718a56", "#7c9360", "#668155", "#91a26d"];
  const count = species === "milkweed" ? 5 : species === "bergamot" ? 4 : 3;
  const heightBase =
    species === "coneflower" ? 1.02 : species === "bergamot" ? 0.95 : 0.67;
  const springScale = month === 4 ? 0.56 : month === 5 ? 0.82 : 1;

  for (let i = 0; i < count; i++) {
    // Blossom detail must not reposition the following stems between months.
    const random = randomFrom(seed ^ Math.imul(i + 1, 0x9e3779b9));
    const angle = i * 2.399963 + random() * 0.35;
    const radius = i === 0 ? 0.015 : 0.06 + random() * 0.09;
    const height = heightBase * (0.81 + random() * 0.27) * springScale;
    const base = new THREE.Vector3(
      Math.cos(angle) * radius * 0.42,
      0.005,
      Math.sin(angle) * radius * 0.42,
    );
    const lean = new THREE.Vector3(
      Math.cos(angle) * radius,
      0,
      Math.sin(angle) * radius,
    );
    const top = base
      .clone()
      .add(lean)
      .add(new THREE.Vector3(0, height, 0));
    const points = [
      base,
      base
        .clone()
        .add(new THREE.Vector3(lean.x * 0.18, height * 0.35, lean.z * 0.18)),
      base
        .clone()
        .add(new THREE.Vector3(lean.x * 0.6, height * 0.72, lean.z * 0.6)),
      top,
    ];
    tube(
      builder,
      points,
      species === "milkweed" ? 0.0085 : 0.0068,
      stemColor,
      8,
    );

    if (!dormant) {
      const leafCount = species === "milkweed" ? 7 : 5;
      for (let j = 0; j < leafCount; j++) {
        const t = 0.14 + (j / leafCount) * 0.66;
        const at = base.clone().lerp(top, t);
        const leafAngle = angle + j * 2.45;
        const length =
          (species === "milkweed" ? 0.18 : 0.21) *
          (1 - t * 0.33) *
          (0.9 + random() * 0.2) *
          springScale;
        const width =
          species === "milkweed"
            ? 0.027
            : species === "bergamot"
              ? 0.047
              : 0.04;
        leaf(
          builder,
          at,
          leafAngle,
          length,
          width,
          foliage[(j + i) % foliage.length],
          species === "bergamot",
          0.03 + random() * 0.04,
        );
        if (species === "bergamot" && j % 2 === 0)
          leaf(
            builder,
            at,
            leafAngle + Math.PI,
            length * 0.84,
            width * 0.9,
            foliage[(j + i + 1) % foliage.length],
            true,
            0.04,
          );
      }
    }
    if (month !== 4) {
      if (species === "coneflower")
        coneflower(builder, top, random, bloom, seedhead);
      else if (species === "bergamot")
        bergamot(builder, top, random, bloom, seedhead);
      else milkweed(builder, top, random, bloom, seedhead);
    }
  }

  // A small basal rosette makes planted individuals feel rooted in the bed.
  if (!dormant) {
    for (let i = 0; i < 5; i++) {
      leaf(
        builder,
        new THREE.Vector3(0, 0.025, 0),
        i * Math.PI * 0.4,
        (0.16 + random() * 0.08) * springScale,
        species === "milkweed" ? 0.026 : 0.039,
        foliage[i % foliage.length],
        species === "bergamot",
        0.018,
      );
    }
  }
  return builder.finish();
}

export default function BotanicalPlant({
  species,
  month,
  seed,
}: BotanicalPlantProps) {
  const geometry = useMemo(
    () => createBotanicalGeometry(species, month, seed),
    [species, month, seed],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial
        vertexColors
        {...botanicalSurface}
        bumpScale={0.0022}
        roughness={0.98}
        metalness={0}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

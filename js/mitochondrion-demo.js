// ~~~ mitochondrion demo (Peptide Lab case study) ~~~
// a small copy of Peptide Lab's mitochondrion: the whole organelle cut open,
// then the electron transport chain inside one of its folds. you can turn it,
// tap a part, and cut off the oxygen to see the chain stop.
// it's drawn with the Three.js this site already has, so nothing loads from
// Peptide Lab. the proteins are measured shapes (data/mitochondrion.json), the
// organelle, the spacing, the movement and the colours are illustrations.
// app.js loads this file and calls mitochondrionDemo(box) when you scroll near
// the demo. if it can't run, the box keeps its picture and link to the real thing
(function () {
  // ~~~ words, shortened from Peptide Lab's own ~~~
  // place is which of the two scenes a stop belongs to, basis says what is
  // measured and what is drawn
  const DRAWN = "Illustration, drawn from published descriptions.";
  const STOPS = {
    whole: {
      tab: "Whole", title: "The mitochondrion", place: "organelle", basis: DRAWN,
      text: "An organelle with two membranes and its own DNA, cut open lengthwise. It carries out oxidative phosphorylation: energy from food pumps protons across the inner membrane, and the protons drive the enzyme that makes ATP, the molecule cells spend as fuel."
    },
    outer: {
      tab: "Outer membrane", title: "Outer membrane", place: "organelle", basis: DRAWN + " Its thickness and the gap are exaggerated.",
      text: "Porins such as VDAC make it permeable to ions and small molecules, so no voltage builds up across it. Proteins are too big to leak through."
    },
    cristae: {
      tab: "Cristae", title: "Cristae", place: "organelle", basis: DRAWN + " Real cristae vary with the tissue and how hard the cell is working.",
      text: "Folds of the inner membrane, and the main site of energy conversion. A narrow neck, the crista junction, joins each fold to the rest, so protons pumped inside can't easily escape."
    },
    matrix: {
      tab: "Matrix", title: "Matrix", place: "organelle", basis: "Illustration. The loops of DNA and the dots are far larger than life.",
      text: "The dense centre holds the citric acid cycle, the ribosomes and loops of mitochondrial DNA, in blue. Its pH is about 7.9 to 8, against 7.2 to 7.4 outside the inner membrane. That difference, with a membrane potential of about 180 mV, is the store of energy ATP synthase uses."
    },
    "complex-1": {
      tab: "Complex I", title: "Complex I", place: "chain", basis: "Measured: human complex I, PDB 5XTD, cryo-EM at 3.7 Å.",
      text: "NADH:ubiquinone oxidoreductase. It takes a pair of electrons from NADH, passes them along a row of iron-sulfur clusters, and moves four protons out of the matrix."
    },
    "complex-3": {
      tab: "Complex III", title: "Complex III", place: "chain", basis: "Measured: human complex III, PDB 5XTE, cryo-EM at 3.4 Å, and cytochrome c, PDB 3ZCF.",
      text: "Cytochrome c reductase, a dimer. It accepts electrons from ubiquinol and hands them one at a time to cytochrome c, the small orange carrier drifting above the membrane, moving protons as it does so."
    },
    "complex-4": {
      tab: "Complex IV", title: "Complex IV", place: "chain", basis: "Measured: human cytochrome c oxidase, PDB 5Z62, cryo-EM at 3.6 Å.",
      text: "Cytochrome c oxidase, where the oxygen you breathe is used. It passes electrons from cytochrome c to oxygen, which joins with protons to form water."
    },
    "atp-synthase": {
      tab: "ATP synthase", title: "ATP synthase", place: "chain", basis: "Measured: human ATP synthase, PDB 8H9S, cryo-EM at 2.5 Å. It turns far slower here than in life.",
      text: "Protons flow back down their gradient through a ring of eight c-subunits and turn it. The shaft turns inside the head, whose catalytic sites change shape in turn and release ATP. SS-31 and MOTS-c are two peptides studied for their effects on mitochondria."
    }
  };

  // the same "random" layout every time
  function seeded(seed) {
    let state = seed >>> 0;
    return function () {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = Math.imul(state ^ (state >>> 15), state | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const smooth = t => t * t * (3 - 2 * t);
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));


  // building the shapes takes a moment, so it's done in short turns and the
  // page can still scroll in between
  let turnStarted = 0;
  async function breathe() {
    if (performance.now() - turnStarted < 9) return;
    await new Promise(done => setTimeout(done));
    turnStarted = performance.now();
  }

  // ~~~ shaders ~~~
  // one made-up photo studio lights everything: a warm lamp up to the left, a
  // cool strip to the right, and a dark room. cheaper than Three.js's own
  // glossy materials, which matters on a phone
  const LIGHT = `
    uniform vec3 uBack; uniform float uBright;
    vec3 lit(vec3 base, vec3 n, vec3 v, float wet) {
      vec3 lamp = normalize(vec3(-0.45, 0.8, 0.55));
      vec3 r = reflect(-v, n);
      float edge = pow(clamp(1.0 - dot(n, v), 0.0, 1.0), 4.0);
      vec3 c = base * (max(dot(n, lamp), 0.0) * vec3(1.5, 1.32, 1.12) + mix(vec3(0.10, 0.07, 0.08), vec3(0.26, 0.32, 0.42), 0.5 + 0.5 * n.y));
      c += wet * smoothstep(0.90, 0.985, dot(r, lamp)) * vec3(1.15, 1.02, 0.88);
      c += wet * smoothstep(0.93, 0.99, dot(r, normalize(vec3(0.8, 0.35, 0.4)))) * vec3(0.16, 0.24, 0.38);
      c += wet * edge * mix(vec3(0.02), vec3(0.22, 0.28, 0.42), smoothstep(-0.1, 0.7, r.y));
      return c;
    }
    vec4 finish(vec3 c, float depth, float alpha) {
      c = mix(c * uBright, uBack, smoothstep(330.0, 760.0, depth));
      c = c * (1.0 + c * 0.12) / (1.0 + c * 0.55);
      return vec4(pow(c, vec3(1.0 / 2.2)), alpha);
    }`;
  const HEAD_VERTEX = `
    uniform float uTime; varying vec3 vN; varying vec3 vP; varying float vOpen;
    void main() {
      vec3 at = instanceMatrix[3].xyz;
      vec3 p = at + position * length(instanceMatrix[0].xyz);
      p.xz += 0.22 * vec2(sin(uTime * 0.9 + at.z * 0.7 + at.x), cos(uTime * 0.8 + at.x * 0.6 - at.z));
      vN = normal; vP = p; vOpen = position.y * sign(at.y);
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    }`;
  const HEAD_FRAGMENT = `${LIGHT}
    varying vec3 vN; varying vec3 vP; varying float vOpen;
    void main() {
      vec3 to = cameraPosition - vP; vec3 v = normalize(to); vec3 n = normalize(vN);
      // beads shade each other where they face into the sheet
      float open = 0.25 + 0.75 * smoothstep(-0.55, 0.6, vOpen);
      gl_FragColor = finish(lit(vec3(0.17, 0.012, 0.008), n, v, 0.45) * open, length(to), 1.0);
    }`;
  const TAIL_VERTEX = `
    uniform float uTime; varying vec3 vN; varying vec3 vP; varying float vUp;
    void main() {
      vec3 at = instanceMatrix[3].xyz;
      vec3 p = (instanceMatrix * vec4(position, 1.0)).xyz;
      p.x += sin(p.y * 0.45 + at.x + uTime * 1.2) * 0.9;
      p.z += cos(p.y * 0.4 + at.z + uTime) * 0.8;
      vN = normal; vP = p; vUp = abs(p.y) / 19.0;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    }`;
  const TAIL_FRAGMENT = `${LIGHT}
    varying vec3 vN; varying vec3 vP; varying float vUp;
    void main() {
      vec3 to = cameraPosition - vP;
      gl_FragColor = finish(lit(vec3(0.42, 0.14, 0.03), normalize(vN), normalize(to), 0.3) * (0.12 + 0.5 * vUp), length(to), 1.0);
    }`;
  // small balls, each with its own colour: ribosomes, protons, electrons
  const BALL_VERTEX = `
    varying vec3 vN; varying vec3 vP; varying vec3 vTone;
    void main() {
      vec4 p = modelMatrix * instanceMatrix * vec4(position, 1.0);
      vN = mat3(modelMatrix) * mat3(instanceMatrix) * normal; vP = p.xyz; vTone = instanceColor;
      gl_Position = projectionMatrix * viewMatrix * p;
    }`;
  const BALL_FRAGMENT = `${LIGHT}
    uniform float uGlow; varying vec3 vN; varying vec3 vP; varying vec3 vTone;
    void main() {
      vec3 to = cameraPosition - vP;
      gl_FragColor = finish(lit(vTone, normalize(vN), normalize(to), 0.6) + vTone * uGlow, length(to), 1.0);
    }`;
  // the proteins and the loops of DNA. light is how buried a spot is: deep
  // inside a protein is darker, which is what makes the ribbons read as solid
  const RIBBON_VERTEX = `
    attribute float light; varying vec3 vN; varying vec3 vP; varying float vLight;
    void main() {
      vec4 p = modelMatrix * vec4(position, 1.0);
      vN = mat3(modelMatrix) * normal; vP = p.xyz; vLight = light;
      gl_Position = projectionMatrix * viewMatrix * p;
    }`;
  const RIBBON_FRAGMENT = `${LIGHT}
    uniform vec3 uTone; uniform float uGlow; varying vec3 vN; varying vec3 vP; varying float vLight;
    void main() {
      vec3 to = cameraPosition - vP; vec3 v = normalize(to); vec3 n = normalize(vN);
      if (dot(n, v) < 0.0) n = -n;
      vec3 c = lit(uTone, n, v, 0.55) + uTone * (0.15 + uGlow + 1.3 * pow(clamp(1.0 - dot(n, v), 0.0, 1.0), 2.4));
      gl_FragColor = finish(c * vLight, length(to), 1.0);
    }`;
  // the two membranes. heat is how far a spot is from the membrane's face, so
  // the cut edge can be bright and the matrix behind it dark and grainy
  const TISSUE_VERTEX = `
    attribute float heat; varying float vHeat; varying vec3 vSpot; varying vec3 vN; varying vec3 vP;
    void main() {
      vec4 p = modelMatrix * vec4(position, 1.0);
      vN = mat3(modelMatrix) * normal; vP = p.xyz; vSpot = position; vHeat = heat;
      gl_Position = projectionMatrix * viewMatrix * p;
    }`;
  const TISSUE_FRAGMENT = `${LIGHT}
    uniform vec3 uTone; uniform vec3 uCore; uniform vec3 uEdge; uniform float uFocus;
    varying float vHeat; varying vec3 vSpot; varying vec3 vN; varying vec3 vP;
    float speck(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.55); }
    float grain(vec2 p) {
      vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(speck(i), speck(i + vec2(1.0, 0.0)), f.x), mix(speck(i + vec2(0.0, 1.0)), speck(i + vec2(1.0, 1.0)), f.x), f.y);
    }
    float pebbles(vec3 p) { float i = floor(p.z); float f = fract(p.z); f = f * f * (3.0 - 2.0 * f); return mix(grain(p.xy + i * 17.3), grain(p.xy + (i + 1.0) * 17.3), f); }
    void main() {
      vec3 to = cameraPosition - vP; vec3 v = normalize(to); vec3 n = normalize(vN);
      if (dot(n, v) < 0.0) n = -n;
      float face = smoothstep(CUT - 0.7, CUT - 0.2, vSpot.z);
      // membranes are studded with proteins, so the skin is pebbled
      float bumps = (1.0 - face) * (pebbles(vSpot * 0.62) + 0.4 * pebbles(vSpot * 1.3));
      vec3 dx = dFdx(vP); vec3 dy = dFdy(vP);
      vec3 sx = cross(dy, n); vec3 sy = cross(n, dx); float spread = dot(dx, sx);
      // seen edge on there's nothing to measure the bumps against
      float square = smoothstep(0.05, 0.4, abs(spread) / (length(dx) * length(dy) + 1e-6));
      n = normalize(abs(spread) * n + 1e-6 * n - sign(spread) * 0.75 * square * (dFdx(bumps) * sx + dFdy(bumps) * sy));
      // a bump can tip a spot away from you, where it would catch a false glint
      float seen = smoothstep(0.02, 0.35, dot(n, v));
      vec3 core = uCore * 0.45 * (0.4 + 0.45 * grain(vSpot.xy * 0.9) + 0.5 * grain(vSpot.xy * 0.13));
      vec3 tone = mix(uTone, core, face * smoothstep(1.2, 3.4, vHeat));
      // deep inside a fold little light arrives
      float deep = mix(0.35 + 0.65 * smoothstep(-52.0, 8.0, vSpot.z), 1.0, face);
      float edge = face * (1.0 - smoothstep(0.7, 2.1, vHeat));
      // a broad soft shine, because a sharp one would glitter on the pebbles
      float shine = pow(max(dot(reflect(-v, n), normalize(vec3(-0.45, 0.8, 0.55))), 0.0), 6.0) * seen * (1.0 - face);
      vec3 c = lit(tone, n, v, 0.0) * (1.0 + 1.2 * shine) * deep * (0.45 + uFocus * 0.6);
      c += uEdge * edge * (0.3 + uFocus * 1.5) + tone * pow(clamp(1.0 - dot(n, v), 0.0, 1.0), 3.0) * 0.5 * seen;
      gl_FragColor = finish(c, length(to), 1.0);
    }`;

  // ~~~ the organelle's shape ~~~
  // in its own units, about 8 nanometres each. a function says how far inside
  // the matrix a point is: a capsule with flat pockets, the cristae, taken out
  const HALF = 104, OUTER = 57, INNER = 51, CUT = 13;
  function capsule(x, y, z, radius) {
    const along = Math.max(0, Math.abs(x) - HALF), bend = y - 6 * Math.sin(x / HALF * 1.7);
    return radius + 2 * Math.sin(x * 0.045) - Math.hypot(along * 0.95, bend, z);
  }
  const FOLDS = Array.from({ length: 13 }, function (_, i) {
    const random = seeded(i * 13 + 5);
    random();
    return { x: -118 + i * 19.6 + (random() - 0.5) * 4, up: i % 2 === 0, lean: (random() - 0.5) * 0.24, reach: 60 + random() * 24, phase: random() * 6 };
  });
  function fold(x, y, z) {
    let nearest = -Infinity;
    for (const { x: at, up, lean, reach, phase } of FOLDS) {
      // a fold is at most 4.5 wide and sways by 5, so a far one is skipped
      if (9.5 + Math.abs(lean * y) - Math.abs(x - at) < nearest) continue;
      const depth = up ? 54 - y : y + 54;
      const sway = at + lean * y + Math.sin(y * 0.07 + phase) * 3 + Math.sin(z * 0.06 + phase) * 2;
      // a narrow neck at the wall, wider inside, rounded at the end
      const width = 2.1 + 2.4 * smooth(clamp((depth - 4) / 16, 0, 1));
      nearest = Math.max(nearest, Math.min(width - Math.hypot(x - sway, Math.max(0, depth - (reach - 5))), 47 - Math.abs(z)));
    }
    return nearest;
  }
  function matrixAt(x, y, z) {
    const skin = capsule(x, y, z, INNER);
    return skin <= -4.5 ? skin : Math.min(skin, -fold(x, y, z));
  }
  const shellAt = (x, y, z) => 1.5 - Math.abs(capsule(x, y, z, OUTER));

  // turns "how far inside" into a mesh with surface nets: one corner for each
  // grid cell the surface passes through
  async function surface(inside, step) {
    const lo = [-168, -70, -64], hi = [168, 70, CUT + 4];
    const [nx, ny, nz] = lo.map((from, a) => Math.ceil((hi[a] - from) / step) + 1);
    const at = (x, y, z) => x + nx * (y + ny * z);
    const field = new Float32Array(nx * ny * nz);
    for (let z = 0, k = 0; z < nz; z++) for (let y = 0; y < ny; y++) {
      const pz = lo[2] + z * step, py = lo[1] + y * step;
      for (let x = 0; x < nx; x++) field[k++] = Math.min(inside(lo[0] + x * step, py, pz), CUT - pz);
      if (y % 8 === 0) await breathe();
    }
    const cornerOf = new Int32Array(field.length).fill(-1);
    const position = [], normal = [], heat = [], index = [];
    const corner = Array.from({ length: 8 }, (_, k) => at(k & 1, k >> 1 & 1, k >> 2 & 1));
    const v = new Float64Array(8), p = [0, 0, 0], g = [0, 0, 0];
    for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) {
      if (y % 8 === 0) await breathe();
      for (let x = 0; x < nx - 1; x++) {
        const cell = at(x, y, z);
        let mask = 0;
        for (let k = 0; k < 8; k++) if ((v[k] = field[cell + corner[k]]) > 0) mask |= 1 << k;
        if (mask === 0 || mask === 255) continue;
        let count = 0;
        p.fill(0);
        for (let a = 0; a < 8; a++) for (let axis = 0; axis < 3; axis++) {
          const b = a | 1 << axis;
          if (b === a || (mask >> a & 1) === (mask >> b & 1)) continue;
          for (let k = 0; k < 3; k++) p[k] += k === axis ? v[a] / (v[a] - v[b]) : a >> k & 1;
          count++;
        }
        for (let k = 0; k < 3; k++) p[k] /= count;
        // the slope of the field at that corner is which way the surface faces
        g.fill(0);
        for (let k = 0; k < 8; k++) for (let axis = 0; axis < 3; axis++) {
          let w = k >> axis & 1 ? v[k] : -v[k];
          for (let o = 0; o < 3; o++) if (o !== axis) w *= k >> o & 1 ? p[o] : 1 - p[o];
          g[axis] += w;
        }
        const length = -Math.hypot(g[0], g[1], g[2]) || -1;
        const spot = [lo[0] + (x + p[0]) * step, lo[1] + (y + p[1]) * step, lo[2] + (z + p[2]) * step];
        cornerOf[cell] = position.length / 3;
        position.push(spot[0], spot[1], spot[2]);
        normal.push(g[0] / length, g[1] / length, g[2] / length);
        heat.push(inside(spot[0], spot[1], spot[2]));
      }
    }
    const quad = (a, b, c, d, flip) => { if (flip) index.push(a, c, b, a, d, c); else index.push(a, b, c, a, c, d); };
    for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) {
      if (y % 8 === 0) await breathe();
      for (let x = 1; x < nx - 1; x++) {
        const cell = at(x, y, z), here = field[cell] > 0;
        const c = (a, b, d) => cornerOf[cell - a - b * nx - d * nx * ny];
        if (here !== field[cell + 1] > 0) quad(c(0, 1, 1), c(0, 0, 1), c(0, 0, 0), c(0, 1, 0), !here);
        if (here !== field[cell + nx] > 0) quad(c(1, 0, 1), c(1, 0, 0), c(0, 0, 0), c(0, 0, 1), !here);
        if (here !== field[cell + nx * ny] > 0) quad(c(1, 1, 0), c(0, 1, 0), c(0, 0, 0), c(1, 0, 0), !here);
      }
    }
    return shape({ position, normal, heat, index });
  }

  function shape({ index, ...parts }) {
    const geometry = new THREE.BufferGeometry();
    Object.keys(parts).forEach(name => geometry.setAttribute(name, new THREE.Float32BufferAttribute(parts[name], name === "heat" || name === "light" ? 1 : 3)));
    geometry.setIndex(index);
    return geometry;
  }

  // ~~~ the proteins ~~~
  // a protein's backbone the way biologists draw it: a flat winding ribbon
  // where the chain is coiled, a round cord everywhere else. coils are
  // recognised from how far apart the measured points sit
  function ribbon(points, open, detail, sides, into) {
    const count = points.length;
    const near = i => points[clamp(i, 0, count - 1)];
    const coiled = points.map(() => 0);
    for (let i = 0; i + 4 < count; i++) {
      const a = near(i).distanceTo(near(i + 3)), b = near(i).distanceTo(near(i + 4));
      if (a > 4.4 && a < 6 && b > 5.2 && b < 7.2) for (let k = 1; k < 4; k++) coiled[i + k] = 1;
    }
    const along = points.map((_, i) => near(i + 2).clone().add(near(i + 1)).sub(near(i - 1)).sub(near(i - 2)));
    // averaged over a whole turn, so the ribbon winds smoothly
    const widths = points.map((_, i) => {
      const sum = new THREE.Vector3();
      for (let k = -3; k <= 3; k++) if (coiled[i + k]) sum.add(along[i + k]);
      return sum.lengthSq() > 0 ? sum : along[i];
    });
    const curve = new THREE.CatmullRomCurve3(points, false, "centripetal");
    const rings = Math.max(8, Math.round((count - 1) * detail));
    const { position, normal, light, index } = into, first = position.length / 3;
    const across = new THREE.Vector3(0, 1, 0), spot = new THREE.Vector3(), wanted = new THREE.Vector3(), out = new THREE.Vector3(), up = new THREE.Vector3();
    for (let r = 0; r <= rings; r++) {
      const u = r / rings;
      curve.getPoint(u, spot);
      const tangent = curve.getTangent(u);
      const at = u * (count - 1), i = Math.min(count - 2, Math.floor(at)), t = smooth(clamp(at - i, 0, 1));
      const flat = coiled[i] * (1 - t) + coiled[i + 1] * t;
      if (flat > 0.02) {
        wanted.lerpVectors(widths[i], widths[i + 1], t);
        wanted.addScaledVector(tangent, -wanted.dot(tangent)).normalize();
        if (wanted.dot(across) < 0) wanted.negate();
        across.lerp(wanted, r === 0 ? 1 : 0.35);
      }
      across.addScaledVector(tangent, -across.dot(tangent));
      if (across.lengthSq() < 1e-4) across.set(tangent.y, tangent.z, tangent.x).addScaledVector(tangent, -(tangent.x * tangent.y + tangent.y * tangent.z + tangent.z * tangent.x));
      across.normalize();
      up.crossVectors(tangent, across);
      const taper = Math.min(1, 0.05 + Math.sqrt(Math.min(r, rings - r) / detail) * 1.4);
      const w = (0.62 + 1.48 * flat) * taper, h = (0.62 - 0.2 * flat) * taper;
      for (let s = 0; s < sides; s++) {
        const c = Math.cos(s / sides * Math.PI * 2), d = Math.sin(s / sides * Math.PI * 2);
        out.copy(spot).addScaledVector(across, c * w).addScaledVector(up, d * h);
        position.push(out.x, out.y, out.z);
        out.copy(across).multiplyScalar(c / w).addScaledVector(up, d / h).normalize();
        normal.push(out.x, out.y, out.z);
        light.push(open[i] * (1 - t) + open[i + 1] * t);
        if (r === rings) continue;
        const a = first + r * sides + s, b = first + r * sides + (s + 1) % sides;
        index.push(a, b, a + sides, b, b + sides, a + sides);
      }
    }
  }

  // a chain in the data file is a start point, then one letter per axis for
  // the step to the next amino acid, in half angstroms
  function unpack([x, y, z, steps]) {
    const points = [new THREE.Vector3(x, y, z).multiplyScalar(0.5)];
    for (let i = 0; i < steps.length; i += 3) {
      x += steps.charCodeAt(i) - 80;
      y += steps.charCodeAt(i + 1) - 80;
      z += steps.charCodeAt(i + 2) - 80;
      points.push(new THREE.Vector3(x, y, z).multiplyScalar(0.5));
    }
    return points;
  }

  // counts neighbours to work out how buried each amino acid is
  function burial(points) {
    const SIZE = 9, cells = new Map();
    const key = (x, y, z) => (x + 200) * 160000 + (y + 200) * 400 + z + 200;
    const cell = p => [p.x, p.y, p.z].map(n => Math.floor(n / SIZE));
    points.forEach(p => { const k = key(...cell(p)); cells.set(k, (cells.get(k) || 0) + 1); });
    return points.map(function (p) {
      const [x, y, z] = cell(p);
      let near = 0;
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) near += cells.get(key(x + a, y + b, z + c)) || 0;
      return 1 - 0.72 * smooth(clamp((near - 40) / 110, 0, 1));
    });
  }

  // where each protein stands along the membrane
  const X = { "complex-1": -196, "complex-3": -22, "complex-4": 82, "atp-synthase": 176 };
  const TONES = {
    "complex-1": { complex: "#2f7fd0" }, "complex-3": { complex: "#4767d8" }, "complex-4": { complex: "#2fa3b8" },
    "cytochrome-c": { protein: "#ff8a3c" }, "atp-synthase": { head: "#3d8ed6", frame: "#27568f", rotor: "#ffab4a" }
  };
  const curve = (...points) => new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));

  // ~~~ the scene ~~~
  function build(canvas, small) {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    const linear = hex => new THREE.Color(hex).convertSRGBToLinear();
    const back = linear("#0a0d13");
    renderer.setClearColor("#0a0d13");
    const scene = new THREE.Scene();
    const time = { value: 2 }, bright = { value: 0 };
    const owned = [renderer];
    let gone = false;
    // something finished after the demo was closed is thrown away at once
    const own = thing => { if (gone) thing.dispose(); else owned.push(thing); return thing; };
    const material = (vertexShader, fragmentShader, uniforms, extra) => own(new THREE.ShaderMaterial(Object.assign({
      vertexShader, fragmentShader, uniforms: Object.assign({ uTime: time, uBack: { value: back }, uBright: bright, uGlow: { value: 0 } }, uniforms)
    }, extra)));
    const add = (mesh, parent, culled) => { mesh.frustumCulled = Boolean(culled); parent.add(mesh); return mesh; };
    const at = new THREE.Matrix4();
    const ball = own(new THREE.SphereGeometry(1, small ? 10 : 14, small ? 7 : 10));
    const organelle = new THREE.Group(), chain = new THREE.Group();
    organelle.rotation.set(0.06, -0.12, 0.04);
    organelle.updateMatrixWorld();
    scene.add(organelle, chain);
    const world = { renderer, scene, time, bright, organelle, chain, focus: {}, picks: [], flows: [] };

    world.makeOrganelle = async function () {
      const tissue = (tone, core, edge) => material(TISSUE_VERTEX, TISSUE_FRAGMENT, {
        uTone: { value: linear(tone) }, uCore: { value: linear(core) }, uEdge: { value: linear(edge) }, uFocus: { value: 0.8 }
      }, { side: THREE.DoubleSide, defines: { CUT: CUT.toFixed(1) }, extensions: { derivatives: true } });
      world.inner = tissue("#8e1f22", "#5b2416", "#ffb45e");
      world.outer = tissue("#6d1420", "#6d1420", "#ff7f5a");
      add(new THREE.Mesh(own(await surface(matrixAt, small ? 2.6 : 2)), world.inner), organelle);
      add(new THREE.Mesh(own(await surface(shellAt, small ? 2.3 : 1.9)), world.outer), organelle);

      // each small loop of DNA is crumpled into the roomiest spot nearby
      const random = seeded(31);
      world.dna = material(RIBBON_VERTEX, RIBBON_FRAGMENT, { uTone: { value: linear("#7fc4ff") }, uGlow: { value: 0.3 } });
      [-84, -46, -6, 34, 74, 112].forEach(function (near) {
        let best = { x: near, y: 0, room: 0 };
        for (let i = 0; i < 500; i++) {
          const x = near + (random() - 0.5) * 34, y = (random() - 0.5) * 84, room = matrixAt(x, y, CUT);
          if (room > best.room) best = { x, y, room };
        }
        const reach = Math.min(best.room, 7) - 1.4;
        const loop = new THREE.CatmullRomCurve3(Array.from({ length: 26 }, function () {
          const angle = random() * Math.PI * 2, r = reach * Math.sqrt(random());
          return new THREE.Vector3(best.x + Math.cos(angle) * r, best.y + Math.sin(angle) * r, CUT + 0.6 + random() * 2.4);
        }), true, "centripetal");
        const tube = own(new THREE.TubeGeometry(loop, small ? 200 : 300, 0.32, 6, true));
        tube.setAttribute("light", new THREE.Float32BufferAttribute(new Float32Array(tube.attributes.position.count).fill(1), 1));
        add(new THREE.Mesh(tube, world.dna), organelle);
      });
      await breathe();

      // ribosomes and proteins, packed over the cut face of the matrix
      const spots = [], place = seeded(8);
      for (let i = 0; i < 24000 && spots.length < 900; i++) {
        const x = (place() - 0.5) * 280, y = (place() - 0.5) * 100;
        if (matrixAt(x, y, CUT) > 2.4) spots.push([x, y]);
      }
      world.dots = material(BALL_VERTEX, BALL_FRAGMENT, { uGlow: { value: 0.2 } });
      const dots = add(new THREE.InstancedMesh(ball, world.dots, spots.length), organelle);
      const tones = ["#c9622e", "#a83a34", "#3f8f94", "#d98a45"].map(linear), ribosome = linear("#f0b468"), pick = seeded(12);
      spots.forEach(function ([x, y], i) {
        const size = i % 5 ? 0.42 + pick() * 0.4 : 1.15;
        dots.setMatrixAt(i, at.makeScale(size, size, size).setPosition(x, y, CUT + 0.2));
        dots.setColorAt(i, i % 5 ? tones[Math.floor(pick() * tones.length)] : ribosome);
      });
    };

    world.makeChain = async function (data) {
      const everything = [];
      const detail = small ? 1.4 : 2.2, sides = small ? 5 : 6;
      async function protein(id, parts, parent, offset) {
        const chains = [];
        for (const name of parts) for (const packed of data.machines[id].parts[name]) chains.push({ name, points: unpack(packed) });
        const all = chains.flatMap(c => c.points), open = burial(all);
        let start = 0;
        const meshes = {};
        for (const { name, points } of chains) {
          const into = meshes[name] = meshes[name] || { position: [], normal: [], light: [], index: [] };
          ribbon(points, open.slice(start, start += points.length), detail, sides, into);
          await breathe();
        }
        const looks = world.focus[id] = world.focus[id] || [];
        for (const name of Object.keys(meshes)) {
          const look = material(RIBBON_VERTEX, RIBBON_FRAGMENT, { uTone: { value: linear(TONES[id][name]) }, uBright: { value: 0 } }, { side: THREE.DoubleSide });
          looks.push(look);
          add(new THREE.Mesh(own(shape(meshes[name])), look), parent, true).position.copy(offset);
          await breathe();
        }
        return all;
      }
      for (const id of ["complex-1", "complex-3", "complex-4"]) {
        const points = await protein(id, ["complex"], chain, new THREE.Vector3(X[id], 0, 0));
        points.forEach(p => { p.x += X[id]; everything.push(p); });
        world.picks.push([id, points]);
      }
      // the rotor turns on its own axle, worked out from the part in the membrane
      const rotorPoints = data.machines["atp-synthase"].parts.rotor.flatMap(unpack), belt = rotorPoints.filter(p => Math.abs(p.y) < 14);
      const axle = belt.reduce((sum, p) => sum.add(p), new THREE.Vector3()).divideScalar(belt.length).setY(0);
      const still = await protein("atp-synthase", ["head", "frame"], chain, new THREE.Vector3(X["atp-synthase"], 0, 0));
      world.rotor = new THREE.Group();
      world.rotor.position.set(X["atp-synthase"] + axle.x, 0, axle.z);
      chain.add(world.rotor);
      const turning = await protein("atp-synthase", ["rotor"], world.rotor, axle.clone().negate());
      const synthase = still.concat(turning);
      synthase.forEach(p => { p.x += X["atp-synthase"]; everything.push(p); });
      world.picks.push(["atp-synthase", synthase]);
      world.courier = new THREE.Group();
      chain.add(world.courier);
      await protein("cytochrome-c", ["protein"], world.courier, new THREE.Vector3());

      // the membrane: two layers of lipids, with room left for the proteins
      const SPACING = 8.6, FRONT = 26, rows = small ? 17 : 26;
      const key = (x, z) => Math.round(x / 3) * 1000 + Math.round(z / 3), filled = new Set();
      everything.forEach(function (p) {
        if (Math.abs(p.y) > 25) return;
        for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) if (dx * dx + dz * dz <= 5) filled.add(key(p.x + dx * 3, p.z + dz * 3));
      });
      const random = seeded(41), near = [], far = [];
      for (let row = 0; row < rows; row++) for (let x0 = -400; x0 <= 400; x0 += SPACING) for (const side of [1, -1]) {
        const x = x0 + (row % 2 ? SPACING / 2 : 0) + (random() - 0.5) * 3.4, z = FRONT - row * SPACING * 0.87 + (random() - 0.5) * 4;
        const lipid = { x, y: side * (19 + (random() - 0.5) * 3), z, size: 2.7 + random() * 0.7 };
        if (!filled.has(key(x, z))) (row < 6 ? near : far).push(lipid);
      }
      const red = material(HEAD_VERTEX, HEAD_FRAGMENT), tail = material(TAIL_VERTEX, TAIL_FRAGMENT);
      [[near, own(new THREE.SphereGeometry(1, small ? 14 : 20, small ? 9 : 13))], [far, ball]].forEach(function ([list, bead]) {
        const heads = add(new THREE.InstancedMesh(bead, red, list.length), chain);
        list.forEach((l, i) => heads.setMatrixAt(i, at.makeScale(l.size, l.size, l.size).setPosition(l.x, l.y, l.z)));
      });
      const tails = add(new THREE.InstancedMesh(own(new THREE.CylinderGeometry(0.75, 0.6, 16, 6, 6, true)), tail, near.length * 2), chain);
      near.forEach((l, i) => [-1.5, 1.5].forEach((leg, k) => tails.setMatrixAt(i * 2 + k, at.makeTranslation(l.x + leg, l.y - Math.sign(l.y) * 9.6, l.z))));

      // what moves: protons out, protons back, electrons along the chain,
      // oxygen in, water and ATP out
      const pump = (x, z) => curve([x - 10, -92, z + 24], [x - 2, -30, z], [x, 0, z], [x + 2, 32, z], [x + 14, 112, z + 18]);
      const one = X["complex-1"], three = X["complex-3"], four = X["complex-4"], turn = X["atp-synthase"] + axle.x, z = axle.z;
      const pumping = ["complex-1", "complex-3", "complex-4"];
      function flow(paths, count, tone, size, speed, scatter, stops, drive, glow) {
        const mesh = add(new THREE.InstancedMesh(ball, material(BALL_VERTEX, BALL_FRAGMENT, { uGlow: { value: glow } }), count), chain), spin = seeded(count * 7 + 1), color = linear(tone);
        const drops = Array.from({ length: count }, function (_, i) {
          mesh.setColorAt(i, color);
          return { path: paths[i % paths.length], from: i / count, off: new THREE.Vector3(spin() - 0.5, spin() - 0.5, spin() - 0.5).multiplyScalar(scatter) };
        });
        world.flows.push({ mesh, drops, size, speed, stops, drive, at: 0, shown: 0 });
      }
      flow([pump(one - 30, -10), pump(one + 20, 0), pump(one + 64, 0), pump(three, 14), pump(four + 6, 8)], 50, "#ff6a5a", 1.7, 0.1, 12, pumping, "chain", 0.5);
      flow([curve([turn - 26, 112, z + 40], [turn - 20, 34, z + 24], [turn - 14, 2, z + 16], [turn - 18, -30, z + 26], [turn - 48, -92, z + 52])], 16, "#ff6a5a", 1.8, 0.12, 18, ["atp-synthase"], "gradient", 0.5);
      flow([
        curve([one - 26, -140, 10], [one - 10, -96, 4], [one - 2, -40, 0], [one + 40, -2, 16], [three - 30, 0, 18], [three - 4, 20, 8], [three + 6, 60, 6]),
        curve([four - 6, 60, 4], [four - 2, 26, 0], [four, 4, 0])
      ], 18, "#ffe08a", 1.5, 0.09, 1.5, pumping, "chain", 1.1);
      flow([curve([four + 60, -70, 40], [four + 26, -26, 18], [four + 4, 2, 0])], 5, "#bfe9ff", 2.3, 0.1, 14, ["complex-4"], "chain", 0.4);
      flow([curve([four, 0, 0], [four - 18, -40, 20], [four - 30, -96, 44])], 8, "#6fc7ff", 1.9, 0.1, 14, ["complex-4"], "chain", 0.4);
      flow([0, 1, 2].map(function (k) {
        const c = Math.cos(k / 3 * Math.PI * 2), s = Math.sin(k / 3 * Math.PI * 2), cx = X["atp-synthase"] + 2 + c * 40, cz = -15 + s * 40;
        return curve([cx - c * 22, -120, cz - s * 22], [cx, -132, cz], [cx + c * 30, -160, cz + s * 30], [cx + c * 78, -196, cz + s * 78]);
      }), 12, "#ffc04d", 2.8, 0.09, 6, ["atp-synthase"], "gradient", 0.9);
      world.trip = curve([three + 6, 66, 6], [three + 40, 84, 14], [four - 26, 82, 12], [four - 6, 66, 4]);
      await breathe();
    };

    world.dispose = function () {
      gone = true;
      owned.forEach(thing => thing.dispose());
      renderer.forceContextLoss();
    };
    return world;
  }

  // ~~~ the demo ~~~
  let last = null; // the demo on the page before this one, so it can be cleared away

  async function run(box, data) {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const small = window.matchMedia("(max-width: 760px)").matches;

    const canvas = document.createElement("canvas");
    const world = build(canvas, small); // throws if there's no WebGL, and the box keeps its picture
    const { renderer, scene } = world;
    let dead = false;
    last = { box, end() { dead = true; world.dispose(); } };
    // the picture stays until the first scene is ready to take its place
    await world.makeOrganelle();
    if (dead || !box.isConnected) return;

    box.innerHTML = `
      <div class="md-stage">
        <p class="md-name" aria-hidden="true" hidden></p>
        <p class="md-hint" aria-hidden="true">Drag to turn · tap a part to go there</p>
        <div class="md-zoom">
          <button type="button" data-turn="-1" aria-label="Turn left"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
          <button type="button" data-turn="1" aria-label="Turn right"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
          <button type="button" data-zoom="0.8" aria-label="Closer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg></button>
          <button type="button" data-zoom="1.25" aria-label="Further away"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg></button>
        </div>
      </div>
      <div class="md-tabs" role="group" aria-label="What to look at">
        ${Object.entries(STOPS).map(([id, stop]) => `<button type="button" data-stop="${id}" aria-pressed="false">${stop.tab}</button>`).join("")}
      </div>
      <div class="md-words">
        <div aria-live="polite"><h3></h3><p class="md-text"></p><p class="md-basis"></p></div>
        <div class="md-air" hidden>
          <button type="button" data-air aria-pressed="false">Cut off the oxygen</button>
          <p class="md-air-note" role="status"></p>
          <div class="md-key"></div>
        </div>
      </div>
      <p class="md-source">Descriptions follow <a href="https://doi.org/10.1186/s12915-015-0201-x" target="_blank" rel="noopener">Kühlbrandt, 2015</a>. Protein shapes are from the Protein Data Bank. <a href="https://peptide-lab-phi.vercel.app/explore/mitochondrion/" target="_blank" rel="noopener">See the full version on the live site</a></p>`;
    const find = selector => box.querySelector(selector);
    const stage = find(".md-stage"), nameTag = find(".md-name");
    canvas.setAttribute("role", "img");
    stage.prepend(canvas);

    const VIEWS = {
      whole: [[-102, 84, 292], [-8, 2, 0]], outer: [[-133, 63, 152], [-66, 18, 0]], cristae: [[-20, 29, 128], [4, 0, 0]], matrix: [[30, 8, 118], [44, -14, 0]],
      "complex-1": [[-220, 40, 262], [-186, -32, 0]], "complex-3": [[-66, 64, 196], [-16, 6, 0]], "complex-4": [[50, 60, 156], [84, 10, 0]], "atp-synthase": [[120, 6, 290], [178, -62, 0]]
    };
    const KEYS = {
      chain: [["proton", "Protons"], ["electron", "Electrons"]], "complex-4": [["oxygen", "Oxygen"], ["water", "Water"]], "atp-synthase": [["proton", "Protons"], ["atp", "ATP"]]
    };
    const camera = new THREE.PerspectiveCamera(38, 1, 1, 900);
    // the camera is always an angle and a distance around a target. `now`
    // eases towards `goal`, so travel, dragging and the buttons can't fight
    const now = { target: new THREE.Vector3(), theta: 0, phi: 1, radius: 1 };
    const goal = { target: new THREE.Vector3(), theta: 0, phi: 1, radius: 1 };
    let stop = "whole", home = 1, place = "organelle", ready = false, air = true;
    let rate = 3, idle = 0, dirty = true, visible = false, looping = false, before = 0;
    // how hard the chain is running, and the proton gradient it keeps up,
    // which takes a moment longer to run down
    const drive = { chain: 1, gradient: 1 };

    function aim(id) {
      const [position, target] = VIEWS[id].map(v => new THREE.Vector3(...v));
      const ball = new THREE.Spherical().setFromVector3(position.sub(target));
      goal.target.copy(target);
      goal.theta = ball.theta;
      goal.phi = ball.phi;
      // a tall narrow picture sees less from the same place, so stand back
      goal.radius = home = ball.radius * (camera.aspect < 1.25 ? (id === "whole" ? 1.45 : 1.2) : 1);
    }
    function arrive() {
      now.target.copy(goal.target);
      Object.assign(now, { theta: goal.theta - 0.25, phi: goal.phi, radius: goal.radius * 1.25 });
    }

    function say() {
      const words = STOPS[stop], chain = words.place === "chain";
      find("h3").textContent = words.title;
      find(".md-text").textContent = words.text;
      find(".md-basis").textContent = words.basis;
      canvas.setAttribute("aria-label", words.title + ", drawn in 3D. The buttons below move between the parts.");
      box.querySelectorAll("[data-stop]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.stop === stop)));
      find(".md-air").hidden = !chain;
      if (!chain) return;
      const keys = stop === "atp-synthase" ? KEYS[stop] : KEYS.chain.concat(KEYS[stop] || []);
      find(".md-key").innerHTML = keys.map(([id, name]) => `<span><i class="md-${id}"></i>${name}</span>`).join("");
      sayAir();
    }
    function sayAir() {
      const button = find("[data-air]");
      button.setAttribute("aria-pressed", String(!air));
      button.textContent = air ? "Cut off the oxygen" : "Let the oxygen back in";
      find(".md-air-note").textContent = air
        ? (stop === "atp-synthase" ? "The chain keeps up the proton gradient, so the rotor turns." : "Electrons are flowing and protons are being pumped.")
        : (stop === "atp-synthase" ? "Nothing is pumping protons, so the gradient runs down and the rotor stops." : "With no oxygen to take the electrons, the whole chain backs up and stops.");
    }

    function go(next) {
      stop = next;
      aim(stop);
      rate = 3;
      nameTag.hidden = true;
      say();
      wake();
    }

    // ~~~ what's under the pointer ~~~
    const ray = new THREE.Raycaster(), point = new THREE.Vector2(), away = new THREE.Vector3();
    const cutFace = new THREE.Plane(new THREE.Vector3(0, 0, 1), -CUT).applyMatrix4(world.organelle.matrixWorld), home3 = world.organelle.matrixWorld.clone().invert();
    function under(event) {
      const area = canvas.getBoundingClientRect();
      point.set((event.clientX - area.left) / area.width * 2 - 1, 1 - (event.clientY - area.top) / area.height * 2);
      ray.setFromCamera(point, camera);
      if (place === "organelle") {
        // where the pointer meets the cut face says which part it's on
        if (!ray.ray.intersectPlane(cutFace, away)) return null;
        const { x, y } = away.applyMatrix4(home3);
        if (matrixAt(x, y, CUT) > 0) return "matrix";
        if (capsule(x, y, CUT, INNER) > 0) return "cristae";
        return capsule(x, y, CUT, OUTER) > -8 ? "outer" : null;
      }
      let best = null, nearest = Infinity;
      world.picks.forEach(([id, points]) => points.forEach(function (p) {
        const depth = away.copy(p).sub(ray.ray.origin).dot(ray.ray.direction);
        if (depth < 1 || depth > nearest || away.lengthSq() - depth * depth > 16) return;
        best = id;
        nearest = depth;
      }));
      return best;
    }

    // ~~~ pointer, buttons and keys ~~~
    let press = null;
    canvas.addEventListener("pointerdown", function (event) {
      if (!event.isPrimary || event.button) return;
      press = { x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, moved: false };
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener("pointermove", function (event) {
      if (!press) {
        if (event.pointerType !== "mouse") return;
        const over = under(event);
        canvas.classList.toggle("md-over", Boolean(over));
        nameTag.hidden = !over;
        if (over) {
          const area = canvas.getBoundingClientRect();
          nameTag.textContent = STOPS[over].tab;
          nameTag.style.transform = `translate(${Math.round(Math.min(event.clientX - area.left + 14, area.width - 150))}px, ${Math.round(event.clientY - area.top + 14)}px)`;
        }
        return;
      }
      if (Math.hypot(event.clientX - press.startX, event.clientY - press.startY) > 6) press.moved = true;
      if (!press.moved) return;
      nameTag.hidden = true;
      canvas.classList.add("md-drag");
      turn((press.x - event.clientX) * 0.006, (press.y - event.clientY) * 0.005);
      press.x = event.clientX;
      press.y = event.clientY;
    });
    function release(event) {
      if (!press) return;
      const tapped = event.type === "pointerup" && !press.moved;
      press = null;
      canvas.classList.remove("md-drag");
      const over = tapped && under(event);
      if (over && over !== stop) go(over);
    }
    canvas.addEventListener("pointerup", release);
    canvas.addEventListener("pointercancel", release);
    canvas.addEventListener("pointerleave", () => { nameTag.hidden = true; });

    function turn(around, over) {
      goal.theta += around;
      goal.phi = clamp(goal.phi + over, 0.45, 1.75);
      rate = 10;
      idle = 0;
      wake();
    }

    box.addEventListener("click", function (event) {
      const button = event.target.closest("button");
      if (!button) return;
      const data = button.dataset;
      if (data.stop) go(data.stop);
      else if ("air" in data) {
        air = !air;
        sayAir();
        wake();
      } else if (data.turn) {
        turn(Number(data.turn) * 0.5, 0);
        rate = 5;
      } else if (data.zoom) {
        goal.radius = clamp(goal.radius * Number(data.zoom), home * 0.5, home * 1.5);
        rate = 5;
        wake();
      }
    });

    // ~~~ drawing ~~~
    const spot = new THREE.Vector3(), put = new THREE.Matrix4();

    function pose(step) {
      const still = calm.matches;
      const ease = speed => still ? 1 : 1 - Math.exp(-step * speed);
      if (!still) world.time.value += step;
      const t = world.time.value;

      // going inside a fold, the picture dips to dark while the scene changes
      const wanted = STOPS[stop].place, moving = wanted !== place;
      const lit = moving ? 0 : 1;
      world.bright.value = still ? lit : clamp(world.bright.value + (lit ? step / 0.7 : -step / 0.3), 0, 1);
      if (moving && world.bright.value === 0 && (wanted === "organelle" || ready)) {
        place = wanted;
        arrive();
        if (still) world.bright.value = 1;
      }
      world.organelle.visible = place === "organelle";
      world.chain.visible = place === "chain";

      // the camera, which waits in the dark until the scene has changed
      const k = moving && place !== wanted ? 0 : ease(rate);
      now.target.lerp(goal.target, k);
      ["theta", "phi", "radius"].forEach(part => { now[part] += (goal[part] - now[part]) * k; });
      idle = press ? 0 : Math.min(1, idle + step * 0.3);
      const drift = still ? 0 : idle;
      camera.position.setFromSphericalCoords(now.radius, now.phi - Math.sin(t * 0.16) * 0.02 * drift, now.theta + Math.sin(t * 0.22) * 0.07 * drift).add(now.target);
      camera.lookAt(now.target);
      camera.updateMatrixWorld();

      if (place === "organelle") {
        const towards = (uniform, value) => { uniform.value += (value - uniform.value) * ease(3); };
        towards(world.inner.uniforms.uFocus, stop === "outer" ? 0.15 : 0.8);
        towards(world.outer.uniforms.uFocus, stop === "cristae" || stop === "matrix" ? 0.15 : 0.8);
        towards(world.dna.uniforms.uGlow, stop === "matrix" ? 0.9 : 0.3);
        towards(world.dots.uniforms.uGlow, stop === "matrix" ? 0.5 : 0.2);
        return;
      }

      drive.chain += (Number(air) - drive.chain) * ease(2);
      drive.gradient += (Number(air) - drive.gradient) * ease(air ? 1.5 : 0.7);
      Object.keys(world.focus).forEach(function (id) {
        const on = id === stop || (id === "cytochrome-c" && (stop === "complex-3" || stop === "complex-4"));
        world.focus[id].forEach(function (look) {
          look.level = look.level === undefined ? Number(on) : look.level + (Number(on) - look.level) * ease(4);
          look.uniforms.uBright.value = (0.34 + 0.7 * look.level) * world.bright.value;
        });
      });
      if (!still) world.rotor.rotation.y += step * 0.5 * drive.gradient;
      world.trip.getPoint(smooth(clamp((Math.sin(t * 0.5) + 0.8) / 1.6, 0, 1)), world.courier.position);
      world.courier.rotation.y = t * 0.3;
      world.flows.forEach(function (flow) {
        flow.shown += (Number(flow.stops.includes(stop)) - flow.shown) * ease(4);
        flow.mesh.visible = flow.shown * drive[flow.drive] > 0.02;
        if (!still) flow.at += step * flow.speed * drive[flow.drive];
        if (!flow.mesh.visible) return;
        flow.drops.forEach(function (drop, i) {
          const u = (drop.from + flow.at) % 1;
          drop.path.getPoint(u, spot).add(drop.off);
          // each one grows in at the start of its path and shrinks at the end
          const s = flow.size * flow.shown * drive[flow.drive] * smooth(clamp(Math.min(u, 1 - u) / 0.08, 0.001, 1));
          flow.mesh.setMatrixAt(i, put.makeScale(s, s, s).setPosition(spot));
        });
        flow.mesh.instanceMatrix.needsUpdate = true;
      });
    }

    let ratio = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2), frames = 0, spent = 0;
    function size() {
      const width = stage.clientWidth, height = stage.clientHeight;
      if (!width || !height) return;
      const tall = camera.aspect < 1.25;
      camera.aspect = width / height;
      camera.fov = camera.aspect < 1.25 ? 46 : 38;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
      if (tall !== camera.aspect < 1.25) aim(stop);
      wake();
    }

    function frame(time) {
      if (dead) return;
      if (!box.isConnected) { end(); return; }
      if (!visible) { looping = false; return; }
      const gap = time - before;
      before = time;
      if (!calm.matches || dirty) {
        dirty = false;
        pose(clamp(gap / 1000, 0, 0.05));
        renderer.render(scene, camera);
      }
      // a device that keeps missing frames draws fewer pixels
      if (!calm.matches && gap < 400 && ++frames > 20) {
        spent += gap;
        if (frames === 70) {
          if (spent / 50 > 27 && ratio > 0.75) {
            ratio = Math.max(0.75, ratio * 0.75);
            size();
          }
          frames = spent = 0;
        }
      }
      if (calm.matches && !dirty) { looping = false; return; }
      requestAnimationFrame(frame);
    }
    function wake() {
      dirty = true;
      if (looping || dead || !visible) return;
      looping = true;
      before = performance.now();
      requestAnimationFrame(frame);
    }

    const watchSize = new ResizeObserver(size), watchView = new IntersectionObserver(function (entries) {
      visible = entries[entries.length - 1].isIntersecting;
      wake();
    });
    const onCalm = () => wake();
    calm.addEventListener("change", onCalm);
    canvas.addEventListener("webglcontextrestored", wake);

    function end() {
      if (dead) return;
      dead = true;
      watchSize.disconnect();
      watchView.disconnect();
      calm.removeEventListener("change", onCalm);
      world.dispose();
    }

    last.end = end;
    say();
    size();
    aim(stop);
    arrive();
    watchSize.observe(stage);
    watchView.observe(stage);

    // the second scene is made while you look at the first
    await world.makeChain(data);
    if (dead) return;
    ready = true;
    box.dataset.chain = "ready";
    wake();
  }

  window.mitochondrionDemo = function (box) {
    if (box.mitochondrionReady || !window.THREE) return;
    box.mitochondrionReady = true;
    const version = new URL(document.querySelector('script[src*="js/app.js"]').src).search;
    fetch("data/mitochondrion.json" + version)
      .then(response => {
        if (!response.ok) throw new Error(response.status);
        return response.json();
      })
      .then(data => {
        if (!box.isConnected) return null;
        if (last) last.end();
        return run(box, data);
      })
      .catch(() => { /* no WebGL or no data: the picture and link stay */ });
  };

  // a demo left behind on another page gives its graphics memory back
  window.addEventListener("hashchange", () => setTimeout(function () {
    if (last && !last.box.isConnected) last.end();
  }, 1000));
})();

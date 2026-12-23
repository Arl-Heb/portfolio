// ~~~ membrane demo (Peptide Lab case study) ~~~
// a small copy of Peptide Lab's opening scene: a cell membrane you can turn,
// and take a lipid, a protein's link or a peptide out of, down to single atoms.
// it's drawn here with the Three.js this site already has, so nothing loads
// from Peptide Lab. the shapes are measured ones (data/membrane.json), the
// sheet's layout, movement and colours are made up.
// app.js loads this file and calls membraneDemo(box) when you scroll near the
// demo. if it can't run, the box keeps its picture and link to the real thing
(function () {
  // ~~~ words, shortened from Peptide Lab's own ~~~
  const STOPS = {
    membrane: {
      tab: "Membrane", title: "The skin of a cell",
      text: "Red beads are the heads of lipids, the blue ribbons are proteins, and the amber shapes drifting above are peptides. Tap any of them to take it out."
    },
    lipid: {
      tab: "Lipid", title: "This is a lipid",
      text: "A red bead stood for the head of this whole molecule. The head likes water and the two tails avoid it, so lipids line up with their tails tucked inside. That makes the skin of the cell."
    },
    protein: {
      tab: "Protein", title: "This is a protein",
      text: "It's a long chain, folded into a shape that decides its job. This one is a receptor, waiting on the outside of the cell for one particular message. Tap it to take out one link."
    },
    amino: {
      tab: "Amino acid", title: "This is an amino acid",
      text: "One link from the blue chain, called tyrosine. Your body builds its proteins from twenty kinds of link, which all join up in the same way."
    },
    peptide: {
      tab: "Peptide", title: "This is a peptide",
      text: "A short chain of the same kind of links. This one has nine. It's oxytocin, which your own body makes. Many peptides carry messages, and drift until they meet a receptor they fit."
    }
  };
  const ELEMENTS = { C: ["Carbon", "#ff9d35"], N: ["Nitrogen", "#3f9bff"], O: ["Oxygen", "#ff4a36"], P: ["Phosphorus", "#a77bff"], S: ["Sulfur", "#ffe36b"] };
  const LINKS = { CYS: "cysteine", TYR: "tyrosine", ILE: "isoleucine", GLN: "glutamine", ASN: "asparagine", PRO: "proline", LEU: "leucine", GLY: "glycine" };

  // what one atom is doing where it is
  function atomNote(stop, atom) {
    const { element, part, name, link } = atom;
    if (stop === "lipid") {
      if (element === "N") return "At the very tip of the head. It carries a positive charge, and water gathers there.";
      if (element === "P") return "In the middle of the head, with four oxygens around it. Together they carry a negative charge.";
      if (part === "tail") return element === "C" ? "Part of a tail. A row of carbons like this is oily, so water stays away from it." : "Part of where a tail is joined on.";
      if (part === "bridge") return element === "C" ? "In the short bridge that holds the two tails to the head." : "Where a tail is joined on.";
      return element === "C" ? "Part of the head, the end that faces the water." : "In the head, next to the phosphorus. Water clings to it.";
    }
    if (stop === "amino") {
      const known = {
        N: "Joins on to the link before it in the chain.", C: "Joins on to the next link in the chain.",
        CA: "The middle of the link. The part that sticks out is attached here.", O: "On the backbone. It helps to hold the folded chain in shape.",
        OH: "At the tip of the part that sticks out. Water clings to it.", CB: "Connects the ring to the backbone."
      };
      return known[name] || "In the ring that makes this link a tyrosine.";
    }
    const where = link ? `Part of ${link[1]}, link ${link[0]} of 9.` : "Part of the small cap on the end of the chain.";
    return element === "S" ? where + " Two sulfurs join here and close part of the chain into a ring." : where;
  }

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

  // ~~~ shaders ~~~
  // one made-up photo studio lights everything: a warm lamp up to the left, a
  // cool strip to the right, and a dark room. cheaper than Three.js's own
  // glossy materials, which matters on a phone
  const LIGHT = `
    uniform vec3 uBack; uniform float uBright;
    vec3 lit(vec3 base, vec3 n, vec3 v, float wet) {
      vec3 lamp = normalize(vec3(-0.45, 0.8, 0.55));
      vec3 r = reflect(-v, n);
      float edge = pow(1.0 - max(dot(n, v), 0.0), 4.0);
      vec3 c = base * (max(dot(n, lamp), 0.0) * vec3(1.5, 1.32, 1.12) + mix(vec3(0.10, 0.07, 0.08), vec3(0.26, 0.32, 0.42), 0.5 + 0.5 * n.y));
      c += wet * smoothstep(0.90, 0.985, dot(r, lamp)) * vec3(1.15, 1.02, 0.88);
      c += wet * smoothstep(0.93, 0.99, dot(r, normalize(vec3(0.8, 0.35, 0.4)))) * vec3(0.16, 0.24, 0.38);
      c += wet * edge * mix(vec3(0.02), vec3(0.22, 0.28, 0.42), smoothstep(-0.1, 0.7, r.y));
      return c;
    }
    vec4 finish(vec3 c, float depth, float alpha) {
      c = mix(c * uBright, uBack, smoothstep(170.0, 400.0, depth));
      c = c * (1.0 + c * 0.12) / (1.0 + c * 0.55);
      return vec4(pow(c, vec3(1.0 / 2.2)), alpha);
    }`;
  // slow waves through the sheet, flat around the middle protein so it stays seated
  const WAVE = `
    uniform float uTime;
    float wave(vec2 p) {
      return (sin(p.x * 0.021 + uTime * 0.55) * 2.6 + sin(p.y * 0.034 - uTime * 0.42 + p.x * 0.012) * 2.0) * smoothstep(30.0, 110.0, length(p));
    }`;
  const HEAD_VERTEX = `${WAVE}
    varying vec3 vN; varying vec3 vP; varying float vOpen;
    void main() {
      vec3 at = instanceMatrix[3].xyz;
      vec3 p = at + position * length(instanceMatrix[0].xyz);
      p.y += wave(at.xz);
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
      vec3 c = lit(vec3(0.30, 0.012, 0.006), n, v, 1.0) * open;
      c += vec3(0.5, 0.07, 0.02) * pow(1.0 - max(dot(n, v), 0.0), 2.5) * 0.5 * open;
      gl_FragColor = finish(c, length(to), 1.0);
    }`;
  const TAIL_VERTEX = `${WAVE}
    varying vec3 vN; varying vec3 vP; varying float vUp;
    void main() {
      vec3 at = instanceMatrix[3].xyz;
      vec3 p = (instanceMatrix * vec4(position, 1.0)).xyz;
      p.x += sin(p.y * 0.45 + at.x + uTime * 1.7) * 0.9;
      p.z += cos(p.y * 0.4 + at.z + uTime * 1.4) * 0.8;
      p.y += wave(at.xz);
      vN = normal; vP = p; vUp = abs(p.y) / 19.0;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    }`;
  const TAIL_FRAGMENT = `${LIGHT}
    varying vec3 vN; varying vec3 vP; varying float vUp;
    void main() {
      vec3 to = cameraPosition - vP;
      gl_FragColor = finish(lit(vec3(0.62, 0.15, 0.025), normalize(vN), normalize(to), 0.35) * (0.25 + 0.6 * vUp), length(to), 1.0);
    }`;
  // atoms and the sticks between them, each with its own colour
  const ATOM_VERTEX = `
    varying vec3 vN; varying vec3 vP; varying vec3 vTone;
    void main() {
      vec4 p = modelMatrix * instanceMatrix * vec4(position, 1.0);
      vN = mat3(modelMatrix) * mat3(instanceMatrix) * normal; vP = p.xyz; vTone = instanceColor;
      gl_Position = projectionMatrix * viewMatrix * p;
    }`;
  const ATOM_FRAGMENT = `${LIGHT}
    varying vec3 vN; varying vec3 vP; varying vec3 vTone;
    void main() {
      vec3 to = cameraPosition - vP;
      gl_FragColor = finish(lit(vTone, normalize(vN), normalize(to), 0.9), length(to), 1.0);
    }`;
  // the soft amber body a peptide has while it drifts. uGrow shrinks it away
  // as the peptide is taken out
  const AMBER_VERTEX = `
    uniform float uGrow; varying vec3 vN; varying vec3 vP;
    void main() {
      vec4 p = modelMatrix * vec4(instanceMatrix[3].xyz + position * 1.9 * uGrow, 1.0);
      vN = mat3(modelMatrix) * normal; vP = p.xyz;
      gl_Position = projectionMatrix * viewMatrix * p;
    }`;
  const AMBER_FRAGMENT = `${LIGHT}
    varying vec3 vN; varying vec3 vP;
    void main() {
      vec3 to = cameraPosition - vP; vec3 v = normalize(to); vec3 n = normalize(vN);
      vec3 c = lit(vec3(0.72, 0.20, 0.015), n, v, 0.8) + vec3(0.9, 0.36, 0.05) * pow(1.0 - max(dot(n, v), 0.0), 2.0) * 0.55;
      gl_FragColor = finish(c, length(to), 1.0);
    }`;
  const RIBBON_VERTEX = `
    varying vec3 vN; varying vec3 vP;
    void main() {
      vec4 p = modelMatrix * vec4(position, 1.0);
      vN = mat3(modelMatrix) * normal; vP = p.xyz;
      gl_Position = projectionMatrix * viewMatrix * p;
    }`;
  const RIBBON_FRAGMENT = `${LIGHT}
    varying vec3 vN; varying vec3 vP;
    void main() {
      vec3 to = cameraPosition - vP; vec3 v = normalize(to); vec3 n = normalize(vN);
      if (dot(n, v) < 0.0) n = -n;
      vec3 tone = vec3(0.022, 0.15, 0.52);
      gl_FragColor = finish(lit(tone, n, v, 0.6) + tone * (0.15 + 1.6 * pow(1.0 - dot(n, v), 2.4)), length(to), 1.0);
    }`;

  // a protein's backbone the way biologists draw it: a flat winding ribbon
  // where the chain is coiled, a round cord everywhere else. coils are
  // recognised from how far apart the measured points sit
  function ribbon(points, detail, sides) {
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
    const position = [], normal = [], index = [];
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
        if (r === rings) continue;
        const a = r * sides + s, b = r * sides + (s + 1) % sides;
        index.push(a, b, a + sides, b, b + sides, a + sides);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
    geometry.setIndex(index);
    return geometry;
  }

  function vectors(flat) {
    const list = [];
    for (let i = 0; i + 2 < flat.length; i += 3) list.push(new THREE.Vector3(flat[i], flat[i + 1], flat[i + 2]));
    return list;
  }

  // a molecule from the data file, moved so its middle is at 0,0,0
  function molecule(stop, data, extra) {
    const at = vectors(data.xyz);
    const middle = new THREE.Box3().setFromPoints(at).getCenter(new THREE.Vector3());
    at.forEach(point => point.sub(middle));
    const atoms = at.map((point, i) => {
      const element = data.element[i];
      return { at: point, element, name: data.name && data.name[i], note: atomNote(stop, Object.assign({ element }, extra(i))) };
    });
    const bonds = [];
    for (let i = 0; i < data.bonds.length; i += 2) bonds.push([data.bonds[i], data.bonds[i + 1]]);
    return { atoms, bonds, middle };
  }

  // ~~~ the scene ~~~
  function build(canvas, data, small) {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    const linear = hex => new THREE.Color(hex).convertSRGBToLinear();
    const back = linear("#0a0d13");
    renderer.setClearColor("#0a0d13");
    const scene = new THREE.Scene();
    const time = { value: 2 };
    const owned = [renderer];
    const own = thing => { owned.push(thing); return thing; };
    const material = (vertexShader, fragmentShader, extra) => own(new THREE.ShaderMaterial(Object.assign({
      vertexShader, fragmentShader, uniforms: { uTime: time, uBack: { value: back }, uBright: { value: 1 }, uGrow: { value: 1 } }
    }, extra)));
    // everything moves in the shader or is always near the middle, so
    // Three.js can't tell what's out of view. draw it all
    const add = (mesh, parent) => { mesh.frustumCulled = false; (parent || scene).add(mesh); return mesh; };
    const matrix = new THREE.Matrix4();

    // the proteins: one measured receptor, and three copies further back
    const chains = data.receptor.map(vectors);
    const backbone = chains.flat();
    const ribbons = chains.map(chain => own(ribbon(chain, small ? 4 : 6, small ? 7 : 10)));
    const blue = material(RIBBON_VERTEX, RIBBON_FRAGMENT, { side: THREE.DoubleSide });
    const farBlue = material(RIBBON_VERTEX, RIBBON_FRAGMENT, { side: THREE.DoubleSide });
    const copies = [[-132, -84], [150, -110], [20, -190]];
    ribbons.forEach(shape => {
      add(new THREE.Mesh(shape, blue));
      copies.forEach(([x, z]) => add(new THREE.Mesh(shape, farBlue)).position.set(x, 0, z));
    });
    const proteinPoints = backbone.concat(copies.flatMap(([x, z]) => backbone.map(p => new THREE.Vector3(p.x + x, p.y, p.z + z))));

    // the sheet: two layers of lipids in loose rows, with room left for the proteins
    const CUT = 26, SPACING = 8.6, rows = small ? 20 : 30, half = small ? 230 : 290;
    const key = (x, z) => Math.round(x / 3) + "," + Math.round(z / 3);
    const filled = new Set();
    proteinPoints.forEach(p => {
      if (Math.abs(p.y) > 25) return;
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) if (dx * dx + dz * dz <= 5) filled.add(key(p.x + dx * 3, p.z + dz * 3));
    });
    const random = seeded(41);
    const lipids = [];
    for (let row = 0; row < rows; row++) for (let x0 = -half; x0 <= half; x0 += SPACING) for (const side of [1, -1]) {
      const x = x0 + (row % 2 ? SPACING / 2 : 0) + (random() - 0.5) * 3.4;
      const z = CUT - row * SPACING * 0.87 + (random() - 0.5) * 4;
      // a ragged far edge with rounded corners
      if (Math.pow(x / half, 4) + Math.pow((z - CUT) / (rows * SPACING * 0.87), 4) > 1 + (random() - 0.5) * 0.2) continue;
      if (!filled.has(key(x, z))) lipids.push({ at: new THREE.Vector3(x, side * (19 + (random() - 0.5) * 3), z), size: 2.7 + random() * 0.7, row });
    }
    const red = material(HEAD_VERTEX, HEAD_FRAGMENT), orange = material(TAIL_VERTEX, TAIL_FRAGMENT);
    // only the front rows are close enough to need round beads, and only
    // their tails can be seen
    const layers = [lipids.filter(l => l.row < 6), lipids.filter(l => l.row >= 6)].map((list, far) => {
      const heads = add(new THREE.InstancedMesh(own(far ? new THREE.SphereGeometry(1, 10, 7) : new THREE.SphereGeometry(1, small ? 16 : 24, small ? 11 : 16)), red, list.length));
      const tails = far ? null : add(new THREE.InstancedMesh(own(new THREE.CylinderGeometry(0.75, 0.6, 16, 7, 6, true)), orange, list.length * 2));
      return { list, heads, tails };
    });
    function layLipids(taken) {
      layers.forEach(({ list, heads, tails }) => {
        list.forEach((lipid, i) => {
          const s = lipid === taken ? 0 : 1, { x, y, z } = lipid.at;
          heads.setMatrixAt(i, matrix.makeScale(lipid.size * s, lipid.size * s, lipid.size * s).setPosition(x, y, z));
          if (tails) [-1.5, 1.5].forEach((leg, k) => tails.setMatrixAt(i * 2 + k, matrix.makeScale(s, s, s).setPosition(x + leg, y - Math.sign(y) * 9.6, z)));
        });
        heads.instanceMatrix.needsUpdate = true;
        if (tails) tails.instanceMatrix.needsUpdate = true;
      });
    }
    layLipids(null);

    // the three molecules that can be taken out
    const links = data.peptide.residues;
    const molecules = {
      lipid: molecule("lipid", data.lipid, i => ({ part: data.lipid.part[i] })),
      amino: molecule("amino", data.amino, i => ({ name: data.amino.name[i] })),
      peptide: molecule("peptide", data.peptide, i => {
        const link = data.peptide.residue[i];
        return { link: LINKS[links[link]] && [link + 1, LINKS[links[link]]] };
      })
    };
    const dark = linear("#1c1716");
    const ball = own(new THREE.SphereGeometry(1, small ? 20 : 28, small ? 14 : 20)), stick = own(new THREE.CylinderGeometry(1, 1, 1, 10));
    const tones = {};
    Object.keys(ELEMENTS).forEach(e => { tones[e] = linear(ELEMENTS[e][1]); });
    Object.values(molecules).forEach(function (m) {
      const skin = material(ATOM_VERTEX, ATOM_FRAGMENT);
      m.group = new THREE.Group();
      m.group.visible = false;
      m.out = 0;
      scene.add(m.group);
      m.balls = add(new THREE.InstancedMesh(ball, skin, m.atoms.length), m.group);
      m.sticks = add(new THREE.InstancedMesh(stick, skin, m.bonds.length), m.group);
      const up = new THREE.Vector3(0, 1, 0), turn = new THREE.Quaternion();
      m.bonds.forEach(([a, b], k) => {
        const from = m.atoms[a].at, along = m.atoms[b].at.clone().sub(from), length = along.length();
        m.sticks.setMatrixAt(k, matrix.compose(from.clone().addScaledVector(along, 0.5), turn.setFromUnitVectors(up, along.normalize()), new THREE.Vector3(0.2, length, 0.2)));
      });
      // picks out one atom, or every atom of one kind, by dimming the rest
      m.light = function (atom, element) {
        const tone = new THREE.Color();
        m.atoms.forEach((a, i) => {
          const on = atom !== null ? i === atom : element === null || a.element === element;
          const r = (a.element === "P" || a.element === "S" ? 0.8 : 0.62) * (on && (atom !== null || element !== null) ? 1.2 : 1);
          m.balls.setMatrixAt(i, matrix.makeScale(r, r, r).setPosition(a.at));
          m.balls.setColorAt(i, on ? tones[a.element] : tone.copy(tones[a.element]).lerp(dark, 0.85));
        });
        m.bonds.forEach((_, k) => m.sticks.setColorAt(k, atom === null && element === null ? tone.setRGB(0.8, 0.7, 0.56) : tone.setRGB(0.1, 0.09, 0.08)));
        [m.balls, m.sticks].forEach(mesh => { mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; });
      };
      m.light(null, null);
    });

    // peptides drifting above. the first is the one you can take
    const lump = own(new THREE.SphereGeometry(1, small ? 10 : 14, small ? 7 : 10));
    const drifters = [[-66, 60, 24], [-150, 96, -60], [96, 112, -40], [-60, 118, -130], [190, 84, -60], [60, 74, -150], [-10, 128, -70]].map((at, i) => {
      const mesh = add(new THREE.InstancedMesh(lump, material(AMBER_VERTEX, AMBER_FRAGMENT), molecules.peptide.atoms.length));
      molecules.peptide.atoms.forEach((a, k) => mesh.setMatrixAt(k, matrix.makeTranslation(a.at.x, a.at.y, a.at.z)));
      return { mesh, at, spin: i * 1.7 };
    });

    return { renderer, scene, time, lipids, layLipids, backbone, proteinPoints, molecules, drifters, blue, farBlue, red, orange, dispose() { owned.forEach(thing => thing.dispose()); renderer.forceContextLoss(); } };
  }

  // ~~~ the demo ~~~
  let last = null; // the demo on the page before this one, so it can be cleared away

  function run(box, data) {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const small = window.matchMedia("(max-width: 760px)").matches;

    const canvas = document.createElement("canvas");
    const world = build(canvas, data, small); // throws if there's no WebGL, and the box keeps its picture
    const { renderer, scene, molecules, lipids, drifters } = world;

    box.innerHTML = `
      <div class="md-stage">
        <p class="md-name" aria-hidden="true" hidden></p>
        <p class="md-hint" aria-hidden="true">Drag to turn · tap something to take it out</p>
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
        <div aria-live="polite"><h3></h3><p class="md-text"></p></div>
        <div class="md-atoms" hidden>
          <div class="md-key" role="group" aria-label="Pick out one kind of atom"></div>
          <p class="md-atom" role="status"></p>
        </div>
      </div>
      <p class="md-source">The protein, lipid, amino acid and peptide are measured shapes from the Protein Data Bank (7KI0, 2B6O and 7RYC). The layout of the sheet, the movement and the colours are illustrative. <a href="https://peptide-lab-phi.vercel.app" target="_blank" rel="noopener">See the full version on the live site</a></p>`;
    const find = selector => box.querySelector(selector);
    const stage = find(".md-stage"), nameTag = find(".md-name"), hint = find(".md-hint");
    canvas.setAttribute("role", "img");
    stage.prepend(canvas);

    // where things that are taken out end up: clear water in front of the cut edge
    const SPOT = new THREE.Vector3(-34, 16, 96);
    const spot = (x, y, z) => [SPOT.x + x, SPOT.y + y, SPOT.z + z];
    const VIEWS = {
      membrane: [[-112, 72, 184], [-16, 17, -20]], lipid: [spot(-12, 7, 52), spot(0, 0, 0)], protein: [[-36, 56, 178], [14, 21, 0]],
      amino: [spot(-7, 5, 21), spot(0, 0, 0)], peptide: [spot(-10, 8, 40), spot(0, 0, 0)]
    };
    const camera = new THREE.PerspectiveCamera(38, 1, 1, 900);
    // the camera is always an angle and a distance around a target. `now`
    // eases towards `goal`, so travel, dragging and the buttons can't fight
    const now = { target: new THREE.Vector3(), theta: 0, phi: 1, radius: 1 };
    const goal = { target: new THREE.Vector3(), theta: 0, phi: 1, radius: 1 };
    let stop = "membrane", home = 1, taken = lipids.find(l => l.row < 2 && l.at.y > 0 && l.at.x > -56), atom = null, element = null;
    let rate = 3, idle = 0, dirty = true, dead = false, visible = false, looping = false, before = 0, dim = 1;

    const ringOf = name => molecules.amino.atoms.find(a => a.name === name).at;
    // turns the tyrosine so its ring faces you
    const ringForward = new THREE.Quaternion().setFromUnitVectors(
      ringOf("CD1").clone().sub(ringOf("CG")).cross(ringOf("CZ").clone().sub(ringOf("CG"))).normalize(), new THREE.Vector3(-0.3, 0.25, 1).normalize());
    const upsideDown = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI);

    const isOut = () => Boolean(molecules[stop]);

    function aim(id) {
      const [position, target] = VIEWS[id].map(v => new THREE.Vector3(...v));
      const ball = new THREE.Spherical().setFromVector3(position.sub(target));
      goal.target.copy(target);
      goal.theta = ball.theta;
      goal.phi = ball.phi;
      // a tall narrow picture sees less from the same place, so stand back
      goal.radius = home = ball.radius * (camera.aspect < 1.25 ? 1.2 : 1);
    }

    function say() {
      const words = STOPS[stop];
      find("h3").textContent = words.title;
      find(".md-text").textContent = words.text;
      canvas.setAttribute("aria-label", words.title + ", drawn in 3D. The buttons below move between the parts.");
      box.querySelectorAll("[data-stop]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.stop === stop)));
      find(".md-atoms").hidden = !isOut();
      hint.textContent = isOut() ? "Each ball is one atom · tap one to see what it does" : "Drag to turn · tap something to take it out";
      if (!isOut()) return;
      const kinds = [...new Set(molecules[stop].atoms.map(a => a.element))];
      find(".md-key").innerHTML = kinds.map(e => `<button type="button" data-element="${e}" aria-pressed="false"><i class="md-${e}"></i>${ELEMENTS[e][0]}</button>`).join("");
      light();
    }

    function light() {
      molecules[stop].light(atom, atom === null ? element : null);
      box.querySelectorAll("[data-element]").forEach(b => b.setAttribute("aria-pressed", String(atom === null && b.dataset.element === element)));
      const picked = atom === null ? null : molecules[stop].atoms[atom];
      find(".md-atom").textContent = picked ? ELEMENTS[picked.element][0] + ". " + picked.note : "Tap an atom to see what it does, or pick a colour to find every one of that kind.";
      wake();
    }

    function go(next, lipid) {
      if (isOut()) molecules[stop].light(null, null);
      atom = element = null;
      stop = next;
      if (lipid) taken = lipid;
      world.layLipids(stop === "lipid" ? taken : null);
      aim(stop);
      rate = 3;
      nameTag.hidden = true;
      say();
      wake();
    }

    // ~~~ what's under the pointer ~~~
    const ray = new THREE.Raycaster(), point = new THREE.Vector2(), away = new THREE.Vector3();
    // the nearest ball the ray goes through, as [index, distance]
    function hit(list, place, radius) {
      let best = -1, nearest = Infinity;
      list.forEach((item, i) => {
        away.copy(place(item));
        const depth = away.sub(ray.ray.origin).dot(ray.ray.direction);
        if (depth < 1 || depth > nearest || away.lengthSq() - depth * depth > radius * radius) return;
        best = i;
        nearest = depth;
      });
      return [best, nearest];
    }
    const put = new THREE.Vector3();
    function waveAt(p) {
      const t = world.time.value;
      return (Math.sin(p.x * 0.021 + t * 0.55) * 2.6 + Math.sin(p.z * 0.034 - t * 0.42 + p.x * 0.012) * 2) * smooth(clamp((Math.hypot(p.x, p.z) - 30) / 80, 0, 1));
    }
    function under(event) {
      const area = canvas.getBoundingClientRect();
      point.set((event.clientX - area.left) / area.width * 2 - 1, 1 - (event.clientY - area.top) / area.height * 2);
      ray.setFromCamera(point, camera);
      if (isOut()) {
        const m = molecules[stop];
        const [i] = hit(m.atoms, a => put.copy(a.at).applyMatrix4(m.group.matrixWorld), event.pointerType === "touch" ? 1.3 : 0.95);
        return i < 0 ? null : { name: ELEMENTS[m.atoms[i].element][0], pick() { atom = atom === i ? null : i; light(); } };
      }
      const [l, lipidAt] = hit(lipids, x => put.set(x.at.x, x.at.y + waveAt(x.at), x.at.z), 3.4);
      const [p, proteinAt] = hit(world.proteinPoints, x => x, 4);
      const [d, driftAt] = hit(drifters, x => x.mesh.position, 9);
      const nearest = Math.min(lipidAt, proteinAt, driftAt);
      if (d >= 0 && nearest === driftAt) return { name: "Peptide", pick() { go("peptide"); } };
      if (p >= 0 && nearest === proteinAt) return stop === "protein" ? { name: "Take out one link", pick() { go("amino"); } } : { name: "Protein", pick() { go("protein"); } };
      if (l >= 0) return { name: "Lipid", pick() { go("lipid", lipids[l]); } };
      return null;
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
          nameTag.textContent = over.name;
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
      if (over) over.pick();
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
      else if (data.element) {
        element = atom === null && element === data.element ? null : data.element;
        atom = null;
        light();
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
    const swayTurn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), from = new THREE.Vector3(), fromTurn = new THREE.Quaternion(), toTurn = new THREE.Quaternion();
    let sway = 0;

    function pose(step) {
      const still = calm.matches;
      const ease = speed => still ? 1 : 1 - Math.exp(-step * speed);
      if (!still) world.time.value += step;
      const t = world.time.value;

      // the camera
      const k = ease(rate);
      now.target.lerp(goal.target, k);
      ["theta", "phi", "radius"].forEach(part => { now[part] += (goal[part] - now[part]) * k; });
      idle = press ? 0 : Math.min(1, idle + step * 0.3);
      const drift = still ? 0 : idle;
      camera.position.setFromSphericalCoords(now.radius, now.phi - Math.sin(t * 0.16) * 0.02 * drift, now.theta + Math.sin(t * 0.22) * 0.07 * drift).add(now.target);
      camera.lookAt(now.target);
      camera.updateMatrixWorld();

      // the rest falls back into the dark behind whatever is out
      dim += ((isOut() ? 0.12 : stop === "protein" ? 0.55 : 1) - dim) * ease(3);
      world.red.uniforms.uBright.value = world.orange.uniforms.uBright.value = dim;
      const blue = isOut() ? 0.09 : 1;
      world.blue.uniforms.uBright.value += (blue - world.blue.uniforms.uBright.value) * ease(3);
      world.farBlue.uniforms.uBright.value = world.blue.uniforms.uBright.value * 0.4;

      drifters.forEach(({ mesh, at, spin }, i) => {
        mesh.position.set(at[0] + Math.sin(t * 0.21 + spin) * 3, at[1] + Math.sin(t * 0.33 + spin * 2) * 2.4, at[2]);
        mesh.rotation.set(t * 0.1 + 0.6 + spin, t * 0.14 + spin, 0.4);
        mesh.material.uniforms.uBright.value = i ? Math.max(0.12, dim) * 0.75 : Math.max(0.12, dim);
      });

      if (!still && isOut() && atom === null) sway += step;
      Object.keys(molecules).forEach(function (id) {
        const m = molecules[id];
        m.out = still ? Number(id === stop) : clamp(m.out + (id === stop ? step / 1.4 : -step / 0.8), 0, 1);
        const s = smooth(m.out);
        m.group.visible = m.out > 0;
        if (id === "peptide") {
          drifters[0].mesh.visible = m.out < 1;
          drifters[0].mesh.material.uniforms.uGrow.value = 1 - s;
          if (m.out > 0) drifters[0].mesh.material.uniforms.uBright.value = 1;
        }
        if (!m.out) return;
        fromTurn.identity();
        if (id === "peptide") {
          from.copy(drifters[0].mesh.position);
          fromTurn.copy(drifters[0].mesh.quaternion);
        } else if (id === "amino") from.copy(m.middle);
        else {
          // the head end lines up with the bead it stood for
          const below = taken.at.y < 0;
          from.copy(taken.at);
          from.y += below ? -m.middle.y : m.middle.y;
          if (below) fromTurn.copy(upsideDown);
        }
        m.group.position.lerpVectors(from, SPOT, s);
        m.group.position.y += Math.sin(s * Math.PI) * 10; // it lifts clear before it comes forward
        toTurn.identity();
        if (id === "amino") toTurn.copy(ringForward);
        toTurn.premultiply(swayTurn.setFromAxisAngle(up, Math.sin(sway * 0.45) * 0.35));
        m.group.quaternion.copy(fromTurn).slerp(toTurn, s);
        if (id === "peptide") {
          drifters[0].mesh.position.copy(m.group.position);
          drifters[0].mesh.quaternion.copy(m.group.quaternion);
        }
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

    aim(stop);
    now.target.copy(goal.target);
    Object.assign(now, { theta: goal.theta - 0.25, phi: goal.phi, radius: goal.radius * 1.3 });
    say();
    size();
    aim(stop);
    watchSize.observe(stage);
    watchView.observe(stage);
    return { box, end };
  }

  window.membraneDemo = function (box) {
    if (box.membraneReady || !window.THREE) return;
    box.membraneReady = true;
    const version = new URL(document.querySelector('script[src*="js/app.js"]').src).search;
    fetch("data/membrane.json" + version)
      .then(response => {
        if (!response.ok) throw new Error(response.status);
        return response.json();
      })
      .then(data => {
        if (!box.isConnected) return;
        if (last) last.end();
        last = run(box, data);
      })
      .catch(() => { /* no WebGL or no data: the picture and link stay */ });
  };

  // a demo left behind on another page gives its graphics memory back
  window.addEventListener("hashchange", () => setTimeout(function () {
    if (last && !last.box.isConnected) last.end();
  }, 1000));
})();

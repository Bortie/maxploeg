// =====================================================================
//  Recepten (Factorio 2.0, basisspel)
//  time = crafttijd (s), out = producten per craft, in = ingrediënten per craft
// =====================================================================
const RECIPES = {
  "iron-plate":         { name: "Iron plate",         time: 3.2, out: 1, machine: "furnace",   in: { "iron-ore": 1 } },
  "copper-plate":       { name: "Copper plate",       time: 3.2, out: 1, machine: "furnace",   in: { "copper-ore": 1 } },
  "stone-brick":        { name: "Stone brick",        time: 3.2, out: 1, machine: "furnace",   in: { "stone": 2 } },
  "steel-plate":        { name: "Steel plate",        time: 16,  out: 1, machine: "furnace",   in: { "iron-plate": 5 } },

  "iron-gear-wheel":    { name: "Iron gear wheel",    time: 0.5, out: 1, machine: "assembler", in: { "iron-plate": 2 } },
  "copper-cable":       { name: "Copper cable",       time: 0.5, out: 2, machine: "assembler", in: { "copper-plate": 1 } },
  "pipe":               { name: "Pipe",               time: 0.5, out: 1, machine: "assembler", in: { "iron-plate": 1 } },
  "electronic-circuit": { name: "Electronic circuit", time: 0.5, out: 1, machine: "assembler", in: { "iron-plate": 1, "copper-cable": 3 } },
  "advanced-circuit":   { name: "Advanced circuit",   time: 6,   out: 1, machine: "assembler", in: { "electronic-circuit": 2, "plastic-bar": 2, "copper-cable": 4 } },
  "engine-unit":        { name: "Engine unit",        time: 10,  out: 1, machine: "assembler", in: { "steel-plate": 1, "iron-gear-wheel": 1, "pipe": 2 } },
  "inserter":           { name: "Inserter",           time: 0.5, out: 1, machine: "assembler", in: { "electronic-circuit": 1, "iron-gear-wheel": 1, "iron-plate": 1 } },
  "transport-belt":     { name: "Transport belt",     time: 0.5, out: 2, machine: "assembler", in: { "iron-gear-wheel": 1, "iron-plate": 1 } },

  "automation-science-pack": { name: "Automation science", time: 5,  out: 1, machine: "assembler", in: { "copper-plate": 1, "iron-gear-wheel": 1 } },
  "logistic-science-pack":   { name: "Logistic science",   time: 6,  out: 1, machine: "assembler", in: { "inserter": 1, "transport-belt": 1 } },
  "chemical-science-pack":   { name: "Chemical science",   time: 24, out: 2, machine: "assembler", in: { "engine-unit": 2, "advanced-circuit": 3, "sulfur": 1 } },
};

const RAW = {
  "iron-ore":    { name: "Iron ore",    mined: true },
  "copper-ore":  { name: "Copper ore",  mined: true },
  "stone":       { name: "Stone",       mined: true },
  "plastic-bar": { name: "Plastic bar", mined: false },
  "sulfur":      { name: "Sulfur",      mined: false },
};

const COLORS = {
  "iron-ore": "#5d7f9e", "iron-plate": "#9db3c7", "steel-plate": "#cfd6dd",
  "copper-ore": "#b85f33", "copper-plate": "#e0874c", "copper-cable": "#f2a65a",
  "stone": "#9c8f76", "stone-brick": "#c2b38f",
  "iron-gear-wheel": "#8a9bab", "pipe": "#76838e",
  "electronic-circuit": "#58b553", "advanced-circuit": "#d9534f", "engine-unit": "#a8946a",
  "inserter": "#e5bf45", "transport-belt": "#d9b33c",
  "plastic-bar": "#e6e6e6", "sulfur": "#e3d64a",
  "automation-science-pack": "#e04848", "logistic-science-pack": "#4cc257", "chemical-science-pack": "#4a8ae0",
};

const MACHINE_LABEL = {
  assembler: { "0.5": "Assembler 1", "0.75": "Assembler 2", "1.25": "Assembler 3" },
  furnace:   { "1": "Stone furnace", "2": "Steel furnace" },
};

const DRILL_RATE = 0.5; // electric mining drill: 0,5 erts/s

// =====================================================================
//  Hulpfuncties
// =====================================================================
const $ = (id) => document.getElementById(id);
const nameOf = (id) => (RECIPES[id] || RAW[id]).name;
const colorOf = (id) => COLORS[id] || "#888";
const fmt = (x) => x.toLocaleString("nl-NL", { maximumFractionDigits: 2 });
const ceil = (x) => Math.ceil(x - 1e-9);

const SVG_NS = "http://www.w3.org/2000/svg";
function svg(tag, attrs = {}, parent) {
  const e = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (parent) parent.appendChild(e);
  return e;
}

// =====================================================================
//  Productkeuze vullen
// =====================================================================
const order = Object.keys(RECIPES).sort((a, b) =>
  (a.includes("science") ? 0 : 1) - (b.includes("science") ? 0 : 1)
);
for (const id of order) {
  const opt = document.createElement("option");
  opt.value = id;
  opt.textContent = RECIPES[id].name;
  $("item").appendChild(opt);
}
$("item").value = "logistic-science-pack";

// =====================================================================
//  Berekening
// =====================================================================
// Telt per item de benodigde snelheid (per seconde) op en onthoudt de maximale diepte,
// zodat elk ingrediënt altijd onder al zijn afnemers in de boom komt te staan.
function expand(item, rate, totals, depth, level) {
  totals[item] = (totals[item] || 0) + rate;
  depth[item] = Math.max(depth[item] ?? 0, level);
  const r = RECIPES[item];
  if (!r) return;
  const crafts = rate / r.out;
  for (const [ing, qty] of Object.entries(r.in)) {
    expand(ing, crafts * qty, totals, depth, level + 1);
  }
}

function compute() {
  const item = $("item").value;
  const ratePerSec = (parseFloat($("rate").value) || 0) / parseFloat($("unit").value);
  const speeds = { assembler: $("assembler").value, furnace: $("furnace").value };
  const beltSpeed = parseFloat($("belt").value);

  const totals = {};
  const depth = {};
  expand(item, ratePerSec, totals, depth, 0);

  const nodes = Object.keys(totals).map((id) => {
    const r = RECIPES[id];
    const node = { id, rate: totals[id], depth: depth[id], belts: totals[id] / beltSpeed };
    if (r) {
      node.kind = r.machine;
      node.machineName = MACHINE_LABEL[r.machine][speeds[r.machine]];
      node.machines = (totals[id] / r.out) * r.time / parseFloat(speeds[r.machine]);
    } else if (RAW[id].mined) {
      node.kind = "drill";
      node.machineName = "Mining drill";
      node.machines = totals[id] / DRILL_RATE;
    } else {
      node.kind = "external";
    }
    return node;
  });

  // Elke stroom: van ingrediënt (from) naar afnemer (to)
  const edges = [];
  for (const id of Object.keys(totals)) {
    const r = RECIPES[id];
    if (!r) continue;
    const crafts = totals[id] / r.out;
    for (const [ing, qty] of Object.entries(r.in)) {
      edges.push({ from: ing, to: id, rate: crafts * qty });
    }
  }

  return { nodes, edges };
}

// =====================================================================
//  Statistieken
// =====================================================================
function renderStats(nodes) {
  const sum = (kind) => nodes.filter((n) => n.kind === kind).reduce((s, n) => s + ceil(n.machines), 0);
  const ore = nodes.filter((n) => n.kind === "drill").reduce((s, n) => s + n.rate * 60, 0);
  const target = nodes.find((n) => n.depth === 0);

  const stats = [
    { label: "Output", value: fmt(target.rate * 60), sub: `${nameOf(target.id)} /min` },
    { label: "Assemblers", value: sum("assembler"), sub: "totaal" },
    { label: "Ovens", value: sum("furnace"), sub: "totaal" },
    { label: "Mining drills", value: sum("drill"), sub: `${fmt(ore)} erts/min` },
  ];

  $("stats").innerHTML = stats.map((s) => `
    <div class="stat">
      <div class="label">${s.label}</div>
      <div class="value">${s.value}</div>
      <div class="sub">${s.sub}</div>
    </div>`).join("");
}

// =====================================================================
//  Graaf (gelaagde boom, grondstoffen onderaan, product bovenaan)
// =====================================================================
const NW = 176;   // blokbreedte
const NH = 66;    // blokhoogte
const HGAP = 34;  // horizontale ruimte
const VGAP = 96;  // verticale ruimte
const PAD = 28;

function layout(nodes, edges) {
  const maxDepth = Math.max(...nodes.map((n) => n.depth));
  const layers = Array.from({ length: maxDepth + 1 }, () => []);
  for (const n of nodes) layers[n.depth].push(n);

  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const widest = Math.max(...layers.map((l) => l.length));
  const width = widest * NW + (widest - 1) * HGAP + PAD * 2;

  const place = (layer) => {
    const lw = layer.length * NW + (layer.length - 1) * HGAP;
    const start = (width - lw) / 2;
    layer.forEach((n, i) => {
      n.x = start + i * (NW + HGAP);
      n.y = PAD + n.depth * (NH + VGAP);
    });
  };

  // Barycenter-heuristiek: zet elk blok onder het gemiddelde van zijn afnemers,
  // zodat lijnen zo min mogelijk kruisen.
  place(layers[0]);
  for (let d = 1; d < layers.length; d++) {
    for (const n of layers[d]) {
      const consumers = edges.filter((e) => e.from === n.id).map((e) => byId[e.to]);
      n.bary = consumers.reduce((s, c) => s + c.x + NW / 2, 0) / consumers.length;
    }
    layers[d].sort((a, b) => a.bary - b.bary);
    place(layers[d]);
  }

  const height = PAD * 2 + layers.length * NH + (layers.length - 1) * VGAP;
  return { width, height, byId };
}

function renderGraph(nodes, edges) {
  const root = $("graph");
  root.innerHTML = "";
  const { width, height, byId } = layout(nodes, edges);
  root.setAttribute("viewBox", `0 0 ${width} ${height}`);
  root.setAttribute("width", width);
  root.setAttribute("height", height);

  const maxRate = Math.max(...edges.map((e) => e.rate), 1e-9);
  const strokeW = (rate) => 2.5 + 11 * Math.sqrt(rate / maxRate);

  // Aansluitpunten verdelen over de breedte van elk blok
  for (const n of nodes) {
    const up = edges.filter((e) => e.from === n.id).sort((a, b) => byId[a.to].x - byId[b.to].x);
    up.forEach((e, i) => (e.sx = n.x + (NW * (i + 1)) / (up.length + 1)));
    const down = edges.filter((e) => e.to === n.id).sort((a, b) => byId[a.from].x - byId[b.from].x);
    down.forEach((e, i) => (e.tx = n.x + (NW * (i + 1)) / (down.length + 1)));
  }

  const gEdges = svg("g", {}, root);
  const gNodes = svg("g", {}, root);
  const gLabels = svg("g", {}, root);

  edges.forEach((e, idx) => {
    const src = byId[e.from];
    const dst = byId[e.to];
    const sy = src.y;           // bovenkant ingrediënt
    const ty = dst.y + NH;      // onderkant afnemer
    const dy = (sy - ty) / 2;
    const d = `M ${e.sx} ${sy} C ${e.sx} ${sy - dy}, ${e.tx} ${ty + dy}, ${e.tx} ${ty}`;

    e.els = [
      svg("path", { d, class: "edge", stroke: colorOf(e.from), "stroke-width": strokeW(e.rate) }, gEdges),
      svg("path", { d, class: "edge-flow" }, gEdges),
    ];
    svg("title", {}, e.els[0]).textContent = `${nameOf(e.from)} → ${nameOf(e.to)}: ${fmt(e.rate * 60)}/min`;

    // Label in het midden van de curve (alleen zichtbaar bij hover)
    const mx = (e.sx + e.tx) / 2;
    const my = (sy + ty) / 2;
    const text = `${fmt(e.rate * 60)}/min`;
    const lw = text.length * 6.8 + 12;
    const label = svg("g", { class: "elabel", transform: `translate(${mx - lw / 2}, ${my - 10})` }, gLabels);
    svg("rect", { width: lw, height: 20, rx: 4 }, label);
    svg("text", { x: lw / 2, y: 14, "text-anchor": "middle" }, label).textContent = text;
    e.els.push(label);
  });

  for (const n of nodes) {
    const g = svg("g", { class: "node", transform: `translate(${n.x}, ${n.y})` }, gNodes);
    svg("rect", { class: "box", width: NW, height: NH, rx: 6 }, g);
    svg("rect", { width: 5, height: NH, rx: 2, fill: colorOf(n.id) }, g);
    svg("text", { class: "title", x: 16, y: 21 }, g).textContent = nameOf(n.id);
    svg("text", { class: "rate", x: 16, y: 38 }, g).textContent = `${fmt(n.rate * 60)}/min`;

    const m = svg("text", { class: "machines", x: 16, y: 55 }, g);
    if (n.kind === "external") {
      m.classList.add("ext");
      m.textContent = "extern (olie)";
    } else {
      m.textContent = `${ceil(n.machines)}× ${n.machineName}`;
    }
    n.el = g;

    // Hover: markeer het blok en alle stromen die erin of eruit gaan
    g.addEventListener("mouseenter", () => {
      root.classList.add("dim");
      g.classList.add("hl");
      for (const e of edges) {
        if (e.from === n.id || e.to === n.id) {
          e.els.forEach((x) => x.classList.add("hl"));
          byId[e.from].el.classList.add("hl");
          byId[e.to].el.classList.add("hl");
        }
      }
    });
    g.addEventListener("mouseleave", () => {
      root.classList.remove("dim");
      root.querySelectorAll(".hl").forEach((x) => x.classList.remove("hl"));
    });
  }
}

// =====================================================================
//  Tabel
// =====================================================================
function renderTable(nodes) {
  const sorted = [...nodes].sort((a, b) => a.depth - b.depth);
  $("table").innerHTML = sorted.map((n) => {
    const machine = n.kind === "external"
      ? `<span class="ext">extern (olie)</span>`
      : n.machineName;
    const count = n.kind === "external"
      ? "–"
      : `<span class="count">${ceil(n.machines)}</span><span class="exact">${fmt(n.machines)}</span>`;
    return `
      <tr>
        <td><span class="swatch" style="background:${colorOf(n.id)}"></span>${nameOf(n.id)}</td>
        <td class="num">${fmt(n.rate * 60)}</td>
        <td>${machine}</td>
        <td class="num">${count}</td>
        <td class="num">${fmt(n.belts)}</td>
      </tr>`;
  }).join("");
}

// =====================================================================
//  Alles bijwerken
// =====================================================================
function update() {
  const { nodes, edges } = compute();
  renderStats(nodes);
  renderGraph(nodes, edges);
  renderTable(nodes);
}

for (const id of ["item", "rate", "unit", "assembler", "furnace", "belt"]) {
  $(id).addEventListener("input", update);
}
update();

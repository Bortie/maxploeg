// ---------- Recepten (Factorio 2.0, basisspel) ----------
// time = crafttijd in seconden, out = aantal producten per craft,
// in = benodigde ingrediënten per craft, machine = 'assembler' of 'furnace'
const RECIPES = {
  "iron-plate":        { name: "Iron plate",        time: 3.2, out: 1, machine: "furnace",   in: { "iron-ore": 1 } },
  "copper-plate":      { name: "Copper plate",      time: 3.2, out: 1, machine: "furnace",   in: { "copper-ore": 1 } },
  "stone-brick":       { name: "Stone brick",       time: 3.2, out: 1, machine: "furnace",   in: { "stone": 2 } },
  "steel-plate":       { name: "Steel plate",       time: 16,  out: 1, machine: "furnace",   in: { "iron-plate": 5 } },

  "iron-gear-wheel":   { name: "Iron gear wheel",   time: 0.5, out: 1, machine: "assembler", in: { "iron-plate": 2 } },
  "copper-cable":      { name: "Copper cable",      time: 0.5, out: 2, machine: "assembler", in: { "copper-plate": 1 } },
  "pipe":              { name: "Pipe",              time: 0.5, out: 1, machine: "assembler", in: { "iron-plate": 1 } },
  "electronic-circuit":{ name: "Electronic circuit",time: 0.5, out: 1, machine: "assembler", in: { "iron-plate": 1, "copper-cable": 3 } },
  "advanced-circuit":  { name: "Advanced circuit",  time: 6,   out: 1, machine: "assembler", in: { "electronic-circuit": 2, "plastic-bar": 2, "copper-cable": 4 } },
  "engine-unit":       { name: "Engine unit",       time: 10,  out: 1, machine: "assembler", in: { "steel-plate": 1, "iron-gear-wheel": 1, "pipe": 2 } },
  "inserter":          { name: "Inserter",          time: 0.5, out: 1, machine: "assembler", in: { "electronic-circuit": 1, "iron-gear-wheel": 1, "iron-plate": 1 } },
  "transport-belt":    { name: "Transport belt",    time: 0.5, out: 2, machine: "assembler", in: { "iron-gear-wheel": 1, "iron-plate": 1 } },

  "automation-science-pack": { name: "Automation science pack (rood)", time: 5,  out: 1, machine: "assembler", in: { "copper-plate": 1, "iron-gear-wheel": 1 } },
  "logistic-science-pack":   { name: "Logistic science pack (groen)",  time: 6,  out: 1, machine: "assembler", in: { "inserter": 1, "transport-belt": 1 } },
  "chemical-science-pack":   { name: "Chemical science pack (blauw)",  time: 24, out: 2, machine: "assembler", in: { "engine-unit": 2, "advanced-circuit": 3, "sulfur": 1 } },
};

// Grondstoffen: mined = gedolven met mining drills, anders extern (olieverwerking)
const RAW = {
  "iron-ore":    { name: "Iron ore",    mined: true },
  "copper-ore":  { name: "Copper ore",  mined: true },
  "stone":       { name: "Stone",       mined: true },
  "plastic-bar": { name: "Plastic bar", mined: false },
  "sulfur":      { name: "Sulfur",      mined: false },
};

const MACHINE_NAMES = {
  assembler: { "0.5": "Assembling machine 1", "0.75": "Assembling machine 2", "1.25": "Assembling machine 3" },
  furnace:   { "1": "Stone furnace", "2": "Steel/electric furnace" },
};

const DRILL_RATE = 0.5; // electric mining drill: 0,5 erts/s

// ---------- Elementen ----------
const el = (id) => document.getElementById(id);
const inputs = ["item", "rate", "unit", "assembler", "furnace", "belt"].map(el);

// Vul de productkeuze; science packs eerst
const order = Object.keys(RECIPES).sort((a, b) => {
  const sa = a.includes("science") ? 0 : 1;
  const sb = b.includes("science") ? 0 : 1;
  return sa - sb;
});
for (const id of order) {
  const opt = document.createElement("option");
  opt.value = id;
  opt.textContent = RECIPES[id].name;
  el("item").appendChild(opt);
}
el("item").value = "logistic-science-pack";

// ---------- Rekenen ----------
const nameOf = (id) => (RECIPES[id] || RAW[id]).name;

const fmt = (x) =>
  x.toLocaleString("nl-NL", { maximumFractionDigits: 2 });

// Loop recursief door de receptenboom en tel de benodigde snelheid (per seconde) per item op.
// depth onthoudt hoe diep een item maximaal voorkomt, voor een nette volgorde in de tabel.
function expand(item, rate, totals, depth, level) {
  totals[item] = (totals[item] || 0) + rate;
  depth[item] = Math.max(depth[item] || 0, level);

  const r = RECIPES[item];
  if (!r) return;

  const craftsPerSec = rate / r.out;
  for (const [ing, qty] of Object.entries(r.in)) {
    expand(ing, craftsPerSec * qty, totals, depth, level + 1);
  }
}

// Bouw de productieboom als geneste lijst (niet opgeteld, per tak)
function buildTree(item, rate) {
  const li = document.createElement("li");
  li.innerHTML = `${nameOf(item)}<span class="rate">${fmt(rate * 60)}/min</span>`;

  const r = RECIPES[item];
  if (r) {
    const ul = document.createElement("ul");
    const craftsPerSec = rate / r.out;
    for (const [ing, qty] of Object.entries(r.in)) {
      ul.appendChild(buildTree(ing, craftsPerSec * qty));
    }
    li.appendChild(ul);
  }
  return li;
}

function update() {
  const item = el("item").value;
  const ratePerSec = (parseFloat(el("rate").value) || 0) / parseFloat(el("unit").value);
  const speeds = { assembler: el("assembler").value, furnace: el("furnace").value };
  const beltSpeed = parseFloat(el("belt").value);

  const totals = {};
  const depth = {};
  expand(item, ratePerSec, totals, depth, 0);

  const ids = Object.keys(totals).sort((a, b) => depth[a] - depth[b]);

  // Productietabel
  const prod = el("production");
  prod.innerHTML = "";
  for (const id of ids) {
    const r = RECIPES[id];
    if (!r) continue;
    const speed = parseFloat(speeds[r.machine]);
    const machines = (totals[id] / r.out) * r.time / speed;
    prod.insertAdjacentHTML("beforeend", `
      <tr>
        <td>${r.name}</td>
        <td class="num">${fmt(totals[id] * 60)}</td>
        <td>${MACHINE_NAMES[r.machine][speeds[r.machine]]}</td>
        <td class="num"><span class="count">${Math.ceil(machines - 1e-9)}</span><span class="exact">(${fmt(machines)})</span></td>
      </tr>`);
  }

  // Grondstoffentabel
  const raw = el("raw");
  raw.innerHTML = "";
  for (const id of ids) {
    const r = RAW[id];
    if (!r) continue;
    const perSec = totals[id];
    const drills = r.mined
      ? `<span class="count">${Math.ceil(perSec / DRILL_RATE - 1e-9)}</span><span class="exact">(${fmt(perSec / DRILL_RATE)})</span>`
      : `<span class="external">extern (olie)</span>`;
    raw.insertAdjacentHTML("beforeend", `
      <tr>
        <td>${r.name}</td>
        <td class="num">${fmt(perSec * 60)}</td>
        <td class="num">${drills}</td>
        <td class="num">${fmt(perSec / beltSpeed)}</td>
      </tr>`);
  }

  // Boom
  const tree = el("tree");
  tree.innerHTML = "";
  const ul = document.createElement("ul");
  ul.appendChild(buildTree(item, ratePerSec));
  tree.appendChild(ul);
}

for (const input of inputs) input.addEventListener("input", update);
update();

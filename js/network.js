// ==========================================================
// Ermittlungsnetzwerk mit D3.js
// Fallakten (Karteikarten) und Themen (Pins) als Netzwerk,
// verbunden mit roten Fäden. Eine Kraft-Simulation (forceSimulation)
// ordnet alles an; Knoten lassen sich mit der Maus verschieben.
// Ein Klick auf ein Thema meldet sich beim Logbuch (Filter).
// ==========================================================

import * as d3 from "https://cdn.jsdelivr.net/npm/d3@7/+esm";


/**
 * Baut aus den Akten die Knoten und Verbindungen fürs Netzwerk.
 * Themen-Knoten werden grösser, je mehr Akten sie haben.
 */
export function buildGraph(cases) {
  const tagCount = new Map();
  cases.forEach((entry) => entry.tags.forEach((tag) => tagCount.set(tag, (tagCount.get(tag) ?? 0) + 1)));

  const nodes = [
    ...cases.map((entry) => ({
      id: `case-${entry.id}`,
      type: "case",
      label: `#${String(entry.id).padStart(3, "0")}`,
      title: entry.title,
    })),
    ...[...tagCount].map(([tag, count]) => ({ id: `tag-${tag}`, type: "tag", label: tag, count })),
  ];

  const links = cases.flatMap((entry) =>
    entry.tags.map((tag) => ({ source: `case-${entry.id}`, target: `tag-${tag}` })),
  );

  return { nodes, links };
}

/**
 * @param {HTMLElement} box - Container für das SVG
 * @param {object[]} cases - Akten aus learnings.json
 * @param {(tag: string) => void} onTagClick - wird beim Klick auf ein Thema aufgerufen
 */
export function drawNetwork(box, cases, onTagClick) {
  const { nodes, links } = buildGraph(cases);
  // Auf schmalen Bildschirmen eine hohe statt breite Zeichenfläche: so bleibt die Schrift lesbar
  const narrow = box.clientWidth < 500;
  const WIDTH = narrow ? 340 : 640;
  const HEIGHT = narrow ? 480 : 380;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const radius = (d) => 9 + d.count * 3;

  const svg = d3
    .select(box)
    .append("svg")
    .attr("class", "network__svg")
    .attr("viewBox", `0 0 ${WIDTH} ${HEIGHT}`)
    .attr("aria-hidden", "true"); // Inhalt steht als Liste daneben (Screenreader)

  // Farbverlauf für die Pinköpfe
  const gradient = svg.append("defs").append("radialGradient")
    .attr("id", "net-pin").attr("cx", "35%").attr("cy", "35%").attr("r", "65%");
  gradient.append("stop").attr("offset", "0%").attr("stop-color", "#8f84e6");
  gradient.append("stop").attr("offset", "55%").attr("stop-color", "#4b3fa8");
  gradient.append("stop").attr("offset", "100%").attr("stop-color", "#2a2166");

  const link = svg.append("g").attr("class", "network__links")
    .selectAll("path").data(links).join("path");

  const node = svg.append("g")
    .selectAll("g").data(nodes).join("g")
    .attr("class", (d) => `network__node network__node--${d.type}`);

  // Fallakten: kleine Karteikarte mit Nummer
  const cards = node.filter((d) => d.type === "case");
  cards.append("rect").attr("x", -30).attr("y", -17).attr("width", 60).attr("height", 34).attr("rx", 2);
  cards.append("text").attr("dy", "0.35em").text((d) => d.label);
  cards.append("title").text((d) => `${d.label} ${d.title}`);

  // Themen: Pin-Kopf (Grösse = Anzahl Akten) mit Etikett darunter
  const tags = node.filter((d) => d.type === "tag");
  tags.append("circle").attr("r", radius);
  const tagLabel = tags.append("g").attr("class", "network__tag-label");
  tagLabel.append("text").attr("dy", (d) => radius(d) + 15).text((d) => d.label);
  // Hintergrund-Etikett passend zur Textbreite (nach dem Zeichnen messen)
  tagLabel.each(function (d) {
    const text = this.querySelector("text").getBBox();
    d3.select(this).insert("rect", "text")
      .attr("x", text.x - 5).attr("y", text.y - 2)
      .attr("width", text.width + 10).attr("height", text.height + 4).attr("rx", 2);
  });
  tags.append("title").text((d) => `${d.label}: ${d.count} Akten – klicken zum Filtern`);
  tags.on("click", (event, d) => {
    if (event.defaultPrevented) return; // war ein Ziehen, kein Klick
    onTagClick(d.label);
  });

  // Kraft-Simulation: Fäden ziehen, Knoten stossen sich ab, alles bleibt in der Mitte
  const simulation = d3.forceSimulation(nodes)
    .force("link", d3.forceLink(links).id((d) => d.id).distance(narrow ? 80 : 100).strength(0.6))
    .force("charge", d3.forceManyBody().strength(narrow ? -260 : -380))
    .force("center", d3.forceCenter(WIDTH / 2, HEIGHT / 2))
    .force("collide", d3.forceCollide((d) => (d.type === "tag" ? radius(d) + 26 : 38)));

  // Faden hängt leicht durch: Bogen über die Mitte, etwas nach unten verschoben
  const thread = (d) => {
    const midX = (d.source.x + d.target.x) / 2;
    const midY = (d.source.y + d.target.y) / 2 + Math.hypot(d.target.x - d.source.x, d.target.y - d.source.y) * 0.12;
    return `M${d.source.x},${d.source.y} Q${midX},${midY} ${d.target.x},${d.target.y}`;
  };

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  const ticked = () => {
    nodes.forEach((d) => {
      d.x = clamp(d.x, 50, WIDTH - 50);
      d.y = clamp(d.y, 24, HEIGHT - 36);
    });
    link.attr("d", thread);
    node.attr("transform", (d) => `translate(${d.x},${d.y})`);
  };

  if (reduceMotion) {
    // Ohne Animation: Simulation im Voraus durchrechnen, dann einmal zeichnen
    simulation.stop();
    simulation.tick(300);
    ticked();
  } else {
    simulation.on("tick", ticked);
  }

  // Verschieben mit Maus oder Finger
  node.call(
    d3.drag()
      .on("start", (event, d) => {
        if (!event.active) simulation.alphaTarget(0.3).restart();
        d.fx = d.x;
        d.fy = d.y;
      })
      .on("drag", (event, d) => {
        d.fx = event.x;
        d.fy = event.y;
        if (reduceMotion) { d.x = event.x; d.y = event.y; ticked(); }
      })
      .on("end", (event, d) => {
        if (!event.active) simulation.alphaTarget(0);
        d.fx = null;
        d.fy = null;
      }),
  );

  // Textfassung für Screenreader und ohne Grafik
  const list = document.createElement("ul");
  list.className = "visually-hidden";
  cases.forEach((entry) => {
    const item = document.createElement("li");
    item.textContent = `Akte ${entry.id} „${entry.title}“: ${entry.tags.join(", ")}`;
    list.append(item);
  });
  box.append(list);
}

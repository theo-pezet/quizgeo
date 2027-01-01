// Shared Shell UI primitives (CP-011): small presentational helpers with no
// lab-specific state. Labs receive esc/btn/heading through their factory
// context and the shell uses the same primitives for its own pages.

export const icons = {
  home: '<path d="M3 10 12 3l9 7v10H3zM9 20v-7h6v7"/>',
  route:
    '<circle cx="5" cy="5" r="2"/><circle cx="19" cy="19" r="2"/><path d="M7 5h9a4 4 0 0 1 0 8H8a3 3 0 0 0 0 6h9"/>',
  lab: '<path d="M9 3h6m-5 0v7L4 20h16l-6-10V3M7 15h10"/>',
  review: '<path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4"/><path d="M12 8v4l3 2"/>',
  mission:
    '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M9 10h6M9 14h6"/>',
  book: '<path d="M12 5c-3-2-6-2-10-1v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1v15"/>',
  skill: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5m-18 5 9 5 9-5"/>',
  chart: '<path d="M4 20h16M6 17V9m6 8V4m6 13v-5"/>',
  code: '<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-14-2 16"/>',
  search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
  ai: '<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3"/>',
  backup: '<path d="M12 3v12m0 0-4-4m4 4 4-4M5 17v3h14v-3"/>',
  passport: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M8.5 17h7"/>',
  settings:
    '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
};

// One formatter for all the lines: making one takes longer than the line itself.
const dateWriter = (options) => {
  let writer;
  return (at) => (Number.isNaN(Date.parse(at)) ? "Invalid Date" : (writer ??= new Intl.DateTimeFormat("en-GB", options)).format(new Date(at)));
};
export const longDate = dateWriter({ day: "numeric", month: "short", year: "numeric" });
export const longTime = dateWriter({ dateStyle: "medium", timeStyle: "short" });
// One element: on a phone each child of a cell takes its own place in the card.
export const withLastPractised = (html, at) => (at ? `<span>${html}<br><span class="tiny muted">Last practised ${longDate(at)}</span></span>` : html);

export const icon = (k) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  icons[k] +
  "</svg>";

export const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

export const btn = (label, action, primary = false) =>
  `<button class="btn ${primary ? "primary" : ""}" data-action="${action}">${label}</button>`;

export const heading = (label, title, desc) =>
  `<div class="eyebrow">${label}</div><h1>${title}</h1><p class="intro">${desc}</p>`;

// Laboratory rows are rendered from the registry metadata: adding a lab or
// changing its availability never requires editing the shell markup.
export const labRowButton = (lab, i) =>
  `<button class="listrow" data-action="lab-${i}"><span class="labicon">${icon(lab.icon)}</span><span class="grow"><strong>${esc(lab.name)}</strong><small>${esc(lab.description)}</small></span><span class="status">${esc(lab.status === "available" ? "Available" : "Planned")}</span><span aria-hidden="true">›</span></button>`;
export const labRows = (labs, all = false, loadingLab = null) =>
  `<div class="rows">${(all ? labs : labs.slice(0, 4))
    .map((lab, i) =>
      lab.id === loadingLab
        ? `<div class="listrow" role="status" aria-busy="true" data-loading-lab="${esc(lab.id)}"><span class="labicon">${icon(lab.icon)}</span><span class="grow"><strong>${esc(lab.name)}</strong><small>Loading the workspace files…</small></span><span class="status">Loading…</span></div>`
        : labRowButton(lab, i),
    )
    .join("")}</div>`;

// Sidebar navigation (Sentier V2): main destinations first, then secondary
// entries. Buttons keep legacy action names where tests/deep links depend on
// them and expose a stable `data-nav` key for the Sentier screen.
export const navHtml = (items, active) => {
  let html = "";
  let lastGroup = null;
  let openSec = false;
  for (const item of items) {
    if (item.group && item.group !== lastGroup) {
      if (openSec) {
        html += "</div>";
        openSec = false;
      }
      lastGroup = item.group;
      if (item.group === "secondary") {
        html += '<div class="nav-sec">';
        openSec = true;
      } else {
        html += `<div class="navlabel">${esc(item.groupLabel ?? item.group)}</div>`;
      }
    }
    html += `<button class="nav ${active === item.key ? "active" : ""}" type="button" ${active === item.key ? 'aria-current="page"' : ""} data-action="${esc(item.action)}" data-nav="${esc(item.key)}"${item.tip ? ` title="${esc(item.tip)}"` : ""}>${icon(item.icon)}<span>${esc(item.label)}${item.sub ? ` <small>${esc(item.sub)}</small>` : ""}</span></button>`;
  }
  if (openSec) html += "</div>";
  return html;
};

export const tabbarHtml = (items, active) =>
  items
    .map(
      (item) =>
        `<button class="tab ${active === item.key ? "active" : ""}" type="button" ${active === item.key ? 'aria-current="page"' : ""} data-action="${esc(item.action)}" data-nav="${esc(item.key)}" aria-label="${esc(item.label)}">${icon(item.icon)}<span>${esc(item.label)}</span></button>`,
    )
    .join("");

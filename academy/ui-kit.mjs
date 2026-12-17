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
};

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
export const labRows = (labs, all = false) =>
  `<div class="rows">${(all ? labs : labs.slice(0, 4))
    .map(
      (lab, i) =>
        `<button class="listrow" data-action="lab-${i}"><span class="labicon">${icon(lab.icon)}</span><span class="grow"><strong>${esc(lab.name)}</strong><small>${esc(lab.description)}</small></span><span class="status">${esc(lab.status === "available" ? "Available" : "Planned")}</span><span aria-hidden="true">›</span></button>`,
    )
    .join("")}</div>`;

export const navHtml = (items, active) =>
  items
    .map(
      ([k, l], i) =>
        `${i === 0 ? '<div class="navlabel">Workspace</div>' : i === 5 ? '<div class="navlabel">Knowledge</div>' : ""}<button class="nav ${active === k ? "active" : ""}" ${active === k ? 'aria-current="page"' : ""} data-action="${k}">${icon(k)}${esc(l)}</button>`,
    )
    .join("");

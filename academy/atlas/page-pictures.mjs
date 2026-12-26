// The pictures of the shop, for Module 1B. They are drawn here and sent to the
// preview as text: a learner's page names a file, and never loads one.
// preserveAspectRatio="none" makes a drawing behave like a photo: with a wrong
// height it is squashed, as the lessons say, and not left between empty bands.
const svg = (width, height, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none">${body}</svg>`;
const rect = (x, y, w, h, fill, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" rx="${r}"/>`;

const files = {
  "lamp.svg": { width: 600, height: 450, shows: "a green lamp on a wooden table",
    art: rect(0, 0, 600, 450, "#dfeae6") + rect(0, 350, 600, 100, "#b98350") + '<path d="M180 200h240l50 150H130z" fill="#fff3bf" opacity=".6"/>' + rect(210, 330, 180, 22, "#1f4d45", 8) + rect(292, 190, 16, 145, "#1f4d45") + '<path d="M230 90h140l50 110H180z" fill="#2f7a6c"/>' },
  "shelf.svg": { width: 600, height: 450, shows: "a pine shelf with three books and a plant",
    art: rect(0, 0, 600, 450, "#eee7da") + rect(60, 280, 480, 26, "#c69355", 4) + rect(110, 306, 18, 60, "#8f6433") + rect(472, 306, 18, 60, "#8f6433") + rect(120, 150, 42, 130, "#2b4c7e") + rect(168, 170, 34, 110, "#b5493b") + rect(208, 140, 46, 140, "#d9a441") + rect(390, 220, 80, 60, "#a3553a", 6) + '<circle cx="430" cy="170" r="56" fill="#4c8a4a"/><circle cx="395" cy="195" r="32" fill="#5fa05c"/>' },
  "stool.svg": { width: 400, height: 600, shows: "a tall stool with four thin legs",
    art: rect(0, 0, 400, 600, "#e6e9ef") + rect(90, 150, 220, 34, "#c08a4e", 14) + '<path d="M120 184l-30 360h20l34-360zM280 184l30 360h-20l-34-360z" fill="#7b5228"/>' + rect(112, 400, 176, 14, "#7b5228") },
  "workshop.svg": { width: 1200, height: 600, shows: "a carpenter's bench with tools on the wall",
    art: rect(0, 0, 1200, 600, "#d8e2e8") + rect(0, 470, 1200, 130, "#a9a197") + rect(120, 60, 300, 210, "#fdf6dc") + rect(264, 60, 10, 210, "#6d5a42") + rect(180, 360, 840, 40, "#b98350", 6) + rect(230, 400, 40, 130, "#8f6433") + rect(930, 400, 40, 130, "#8f6433") + rect(600, 90, 20, 170, "#8f6433") + rect(560, 80, 100, 36, "#5a636b", 6) + rect(740, 90, 16, 180, "#8f6433") + rect(728, 90, 160, 60, "#8b98a3") + rect(420, 320, 200, 40, "#d9b98a", 4) },
  "wave.svg": { width: 600, height: 40, shows: "a thin blue wave, only there to look nice",
    art: '<path d="M0 20q25-20 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0" fill="none" stroke="#3b7ea1" stroke-width="6"/>' },
};

export const SHOP_PICTURES = Object.freeze(Object.fromEntries(Object.entries(files).map(([name, { width, height, shows, art }]) =>
  [name, Object.freeze({ width, height, shows, uri: "data:image/svg+xml," + encodeURIComponent(svg(width, height, art)) })])));
export const shopPicture = (name) => (Object.hasOwn(SHOP_PICTURES, name) ? SHOP_PICTURES[name] : null);

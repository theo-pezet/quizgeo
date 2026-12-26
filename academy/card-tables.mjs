// A table of four to six columns cannot be read on a phone: its words are cut
// letter by letter. This adds to each cell the title of its column, so that
// academy.css can show each row as a card there. The roles keep the table a
// table for a screen reader, whatever the display.
//
// It reads only markup made by Academy: attribute values never hold a “>”.
const text = (html) => html.replace(/<[^>]*>/g, "").trim();

export function cardTables(html) {
  return html.replace(/<table class="table"([^>]*)>([\s\S]*?)<\/table>/g, (whole, more, inside) => {
    const [head] = /<thead>[\s\S]*?<\/thead>/.exec(inside) ?? [""];
    const labels = [...head.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/g)].map((m) => text(m[1]));
    if (labels.length < 3) return whole;
    const [caption] = /^\s*<caption[\s\S]*?<\/caption>/.exec(inside) ?? [""];
    const body = inside.slice(caption.length).replace(head, "").replace(/<tr\b([^>]*)>([\s\S]*?)<\/tr>/g, (_, attrs, cells) => {
      let i = 0;
      return `<tr role="row"${attrs}>${cells.replace(/<(td|th)\b/g, (_, tag) => `<${tag} role="${tag === "th" ? "rowheader" : "cell"}" data-label="${labels[i++] ?? ""}"`)}</tr>`;
    });
    return `<table class="table cardtable" role="table"${more}>${caption}${head.replace("<thead", '<thead role="rowgroup"').replace("<tr", '<tr role="row"').replace(/<th\b/g, '<th role="columnheader"')}${body.replace("<tbody", '<tbody role="rowgroup"')}</table>`;
  });
}

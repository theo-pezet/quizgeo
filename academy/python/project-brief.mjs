// What to do in a project made from a template: one sentence, the files to
// write, then the template's own README. Pure functions: ui.mjs draws them.
export const PROJECT_GOALS = Object.freeze({
  "campaign-report": "Turn a messy campaign export into a report a marketing team can use.",
  "ab-reanalysis": "Check four A/B tests again and say which ones can support a decision.",
  "weekly-report": "Write a program that produces the weekly report on its own.",
  "seo-crawl-audit": "Read saved pages and list the SEO problems to fix first.",
  "api-data-pipeline": "Collect orders from a simulated API and store only the valid ones.",
  "churn-model": "Predict which customers may leave, and say how far to trust the result.",
  "harbor-pine-orders": "Find out which orders of the shop make money, then advise the shop.",
  "harbor-pine-delivery": "Compare five delivery rules on every order of the shop, then say when the best one changes.",
  "harbor-pine-search": "Read two months of search results, and say which pages to improve first, in euros.",
  "harbor-pine-adverts": "Read 77 searches word by word, and say which words the shop must stop paying for.",
  "harbor-pine-move": "Give each page of the old site its new address, and say which ones the shop gives up.",
  "harbor-pine-server": "Write the rules of the shop's server, play one day of requests again, then say who needs help and who needs watching.",
  "harbor-pine-monday": "Write the program that makes the weekly report of the shop, for any Monday.",
  "harbor-pine-assistant": "Judge two prompts on 40 sorted messages, then say whether the shop can use the assistant.",
});

// The module that teaches what each project needs, in the order of the lab.
export const PROJECT_AFTER = Object.freeze({
  "harbor-pine-orders": "text-and-files",
  "harbor-pine-delivery": "text-and-files",
  "harbor-pine-search": "text-and-files",
  "harbor-pine-adverts": "text-and-files",
  "harbor-pine-monday": "text-and-files",
  "campaign-report": "data-pandas",
  "ab-reanalysis": "statistics",
  "weekly-report": "time-series",
  "harbor-pine-move": "web-first-steps",
  "harbor-pine-server": "server-first-steps",
  "seo-crawl-audit": "web-data",
  "api-data-pipeline": "web-data",
  "churn-model": "towards-ai-engineering",
  "harbor-pine-assistant": "language-model-steps",
});

const TO_WRITE = /\bNotImplementedError\b/;
// Files the template leaves to the learner, with their state in this project.
export function filesToWrite(template, contentOf) {
  return Object.keys(template.files)
    .filter((path) => TO_WRITE.test(template.files[path]))
    .map((path) => {
      const now = contentOf(path);
      const state = now == null ? "deleted" : now === template.files[path] ? "to write" : TO_WRITE.test(now) ? "started" : "written";
      return { path, state };
    });
}
export const writtenAnswer = (template) => Object.keys(template.files).find((p) => p.endsWith(".md") && p !== "README.md") ?? null;

// Is a guided project finished? Nothing records it, so read what is saved: no
// code left to write, a conclusion that is not the empty one, and every line of
// the self-assessment ticked. The learner's own judgement, never a score.
export function projectState(template, contentOf, ticked = []) {
  const files = filesToWrite(template, contentOf), answer = writtenAnswer(template);
  const written = files.filter((f) => f.state === "written").length;
  const concluded = !answer || ![undefined, null, template.files[answer]].includes(contentOf(answer));
  const left = [...(written < files.length ? ["the code"] : []), ...(concluded ? [] : [answer]), ...(template.grid.every((_, i) => ticked.includes(i)) ? [] : ["the self-assessment"])];
  return { files, written, left, finished: !left.length };
}

const escapeHtml = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const inline = (t) => escapeHtml(t).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");

// The small part of Markdown our READMEs use. Everything is escaped first;
// links and raw HTML stay plain text.
export function instructionsHtml(markdown, codeLabel = "Commands") {
  const out = [];
  let text = [], items = null, code = null;
  const flush = () => {
    if (text.length) out.push(`<p>${inline(text.join(" "))}</p>`);
    if (items) out.push(`<${items.tag}>${items.list.map((x) => `<li>${inline(x)}</li>`).join("")}</${items.tag}>`);
    text = [];
    items = null;
  };
  const endCode = () => {
    if (code) out.push(`<pre class="pycode" tabindex="0" role="region" aria-label="${codeLabel}">${escapeHtml(code.lines.join("\n").trimEnd())}</pre>`);
    code = null;
  };
  for (const line of markdown.split("\n")) {
    if (code?.fenced) {
      if (line.startsWith("```")) endCode();
      else code.lines.push(line);
      continue;
    }
    if (code && (line.startsWith("    ") || !line.trim())) {
      code.lines.push(line.slice(4));
      continue;
    }
    endCode();
    const heading = /^(#{1,3}) (.*)/.exec(line);
    const item = /^(?:([-*])|\d+\.) (.*)/.exec(line);
    if (line.startsWith("```")) {
      flush();
      code = { fenced: true, lines: [] };
    } else if (!line.trim()) flush();
    else if (heading) {
      flush();
      if (heading[1] !== "#") out.push(heading[1] === "##" ? `<h3>${inline(heading[2])}</h3>` : `<h4>${inline(heading[2])}</h4>`);
    } else if (item) {
      const tag = item[1] ? "ul" : "ol";
      if (items?.tag !== tag) flush();
      if (text.length) flush();
      items ??= { tag, list: [] };
      items.list.push(item[2]);
    } else if (items && /^\s+\S/.test(line)) items.list.push(items.list.pop() + " " + line.trim().replace(/^- /, "– "));
    else if (!text.length && !items && line.startsWith("    ")) code = { fenced: false, lines: [line.slice(4)] };
    else {
      if (items) flush();
      text.push(line.trim());
    }
  }
  endCode();
  flush();
  return out.join("");
}

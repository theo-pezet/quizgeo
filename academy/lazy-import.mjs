// Lazy module loader shared by the shell and modules that delegate work only
// when data is present. The single-file standalone build rewrites literal
// relative importLazy targets to embedded Blob URLs.
export async function importLazy(specifier, attempt = 0, base = import.meta.url) {
  const target = String(specifier);
  if (target.startsWith("blob:") || target.startsWith("data:")) return import(target);
  const url = new URL(target, base);
  if (attempt) url.searchParams.set("retry", String(attempt));
  return import(url.href).catch(async (e) => {
    if (!(e instanceof SyntaxError)) throw e;
    // A new file next to an older one already in this page: a name is missing.
    // Safari keeps its modules even for the page after a reload; asking for them
    // again, past its memory, lets the next reload bring the whole update in.
    const mine = performance.getEntriesByType("resource").map((r) => r.name).filter((name) => name.startsWith(url.origin + "/") && name.endsWith(".mjs"));
    await Promise.all([...new Set(mine)].map((name) => fetch(name, { cache: "reload" }).then((r) => r.text()).catch(() => {})));
    throw new SyntaxError("The Academy was updated while this page was open. Try again, or reload the page, to get the new version.", { cause: e });
  });
}

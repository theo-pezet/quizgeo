// Lazy module loader shared by the shell and modules that delegate work only
// when data is present. The single-file standalone build rewrites literal
// relative importLazy targets to embedded Blob URLs.
export async function importLazy(specifier, attempt = 0, base = import.meta.url) {
  const target = String(specifier);
  if (target.startsWith("blob:") || target.startsWith("data:")) return import(target);
  const url = new URL(target, base);
  if (attempt) url.searchParams.set("retry", String(attempt));
  return import(url.href);
}

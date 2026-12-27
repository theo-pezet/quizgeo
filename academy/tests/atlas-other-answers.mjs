// Other right answers for Modules 4 to 10, in the JavaScript that people meet
// outside the lessons. forms-modern.test.mjs checks that the tests accept them.
const q=(...ids)=>ids.map(i=>`const ${i.replace(/-(\w)/g,(m,a)=>a.toUpperCase())} = document.querySelector("#${i}");`).join("\n")+"\n";
const data=`const products = JSON.parse(document.querySelector("#shop-data").textContent);\n`;
const li = "const li = (t) => { const l = document.createElement('li'); l.textContent = t; return l; };\n";
export const OTHER_ANSWERS={
"atlas.forms-reading":[q("signup","name","email","confirmation").replace(/const name /,"const nameInput ")+"signup.addEventListener('submit', (event) => {\n event.preventDefault();\n confirmation.textContent = `Thank you, ${nameInput.value}. News will go to ${email.value}.`;\n});",
q("signup","email","confirmation")+"const field = document.getElementById('name');\nsignup.onsubmit = function (event) {\n confirmation.textContent = 'Thank you, ' + field.value + '. News will go to ' + email.value + '.';\n return false;\n};"],
"atlas.forms-validating":[q("signup","email","name-error","email-error","confirmation")+`const nameInput=document.querySelector("#name");
signup.addEventListener("submit", (e) => { e.preventDefault();
 const n = nameInput.value.trim(); const m = email.value.trim();
 const parts = m.split("@");
 const okMail = parts.length === 2 && parts[0].length > 0 && !m.includes(" ") && parts[1].split(".").length >= 2 && parts[1].split(".").every((p) => p.length > 0);
 nameError.textContent = n ? "" : "Enter your name.";
 emailError.textContent = okMail ? "" : "Enter an email like name@example.com.";
 confirmation.textContent = n && okMail ? \`Welcome, \${n}.\` : "Check your answers.";
});`,
q("signup","email","name-error","email-error","confirmation")+`const nameInput=document.querySelector("#name");
signup.addEventListener("submit", function (e) { e.preventDefault(); let ok = true;
 nameError.textContent = ""; emailError.textContent = "";
 if (nameInput.value.trim().length === 0) { nameError.textContent = "Enter your name."; ok = false; }
 if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email.value)) { emailError.textContent = "Enter an email like name@example.com."; ok = false; }
 if (ok) { confirmation.textContent = "Welcome, " + nameInput.value.trim() + "."; } else { confirmation.textContent = "Check your answers."; }
});`],
"atlas.forms-errors":[q("delivery","street","street-error","city","city-error","result")+`
const fields = [{ f: street, m: streetError, t: "Enter your street." }, { f: city, m: cityError, t: "Enter your city." }];
fields.forEach((x) => { x.f.addEventListener("input", () => { x.m.textContent = ""; x.f.classList.remove("field-error"); x.f.setAttribute("aria-invalid", "false"); }); });
delivery.addEventListener("submit", (e) => { e.preventDefault(); let first = null;
 for (const x of fields) { if (x.f.value.trim() === "") { x.m.textContent = x.t; x.f.classList.add("field-error"); x.f.setAttribute("aria-invalid", "true"); if (!first) { first = x.f; } } }
 if (first) { first.focus(); } else { result.textContent = "Address saved."; } });`,
q("delivery","street","street-error","city","city-error","result")+`
const bad=(f,m,t)=>{m.textContent=t;f.classList.add("field-error");f.setAttribute("aria-invalid",true);};
const good=(f,m)=>{m.textContent="";f.classList.remove("field-error");f.removeAttribute("aria-invalid");};
street.addEventListener("input",()=>good(street,streetError)); city.addEventListener("input",()=>good(city,cityError));
delivery.addEventListener("submit",(e)=>{e.preventDefault(); good(street,streetError);good(city,cityError);
 const s=!street.value.trim(), c=!city.value.trim(); if(s)bad(street,streetError,"Enter your street."); if(c)bad(city,cityError,"Enter your city.");
 if(s)street.focus(); else if(c)city.focus(); else result.textContent="Address saved.";});`],
"atlas.forms-state":[q("quantity","delivery","gift","terms","total","pay")+`
function update() { const n = parseFloat(quantity.value); const ok = Number.isInteger(n) && n >= 1 && n <= 10;
 let price = n * 24; switch (delivery.value) { case "standard": price += 5; break; case "express": price += 12; break; }
 if (gift.checked) price += 3;
 total.textContent = ok ? \`Total: €\${price}\` : "Total: check the quantity"; pay.disabled = !ok || !terms.checked; }
[quantity, delivery, gift, terms].forEach((x) => x.addEventListener("change", update)); quantity.addEventListener("input", update); update();`,
q("quantity","delivery","gift","terms","total","pay")+`
const form = document.querySelector("form");
function update() { const n = parseInt(quantity.value, 10); const ok = String(n) === quantity.value && n > 0 && n < 11;
 if (!ok) { total.textContent = "Total: check the quantity"; pay.disabled = true; return; }
 let sum = 24 * n; if (delivery.value == "standard") { sum = sum + 5; } else if (delivery.value == "express") { sum = sum + 12; } if (gift.checked == true) { sum = sum + 3; }
 total.textContent = "Total: €" + sum; pay.disabled = !terms.checked; }
for (const x of [quantity, delivery, gift, terms]) { x.addEventListener("input", update); x.addEventListener("change", update); } update();`],
"atlas.forms-submission":[q("request","message","send","edit","status","count")+`let n = 0;
request.addEventListener("submit", (e) => { e.preventDefault(); const t = message.value.trim(); if (!t) { status.textContent = "Write your question first."; } else { n++; status.textContent = \`Sent: \${t}\`; count.textContent = \`Questions sent: \${n}\`; message.disabled = true; send.disabled = true; edit.disabled = false; } });
edit.addEventListener("click", () => { message.disabled = false; send.disabled = false; edit.disabled = true; status.textContent = "Editing."; message.focus(); });`,
q("request","message","send","edit","status","count")+`let n = 0;
request.addEventListener("submit", (e) => { e.preventDefault(); const t = message.value.trim(); if (!t) { status.textContent = "Write your question first."; return; } n += 1; status.textContent = "Sent: " + t; count.textContent = "Questions sent: " + n; message.setAttribute("disabled", ""); send.setAttribute("disabled", ""); edit.removeAttribute("disabled"); });
edit.addEventListener("click", () => { message.removeAttribute("disabled"); send.removeAttribute("disabled"); edit.setAttribute("disabled", ""); status.textContent = "Editing."; message.focus(); });`],
"atlas.forms-debugging":[q("basket-form","quantity","quantity-error","basket")+`let items = 0;
basketForm.addEventListener("submit", (event) => { event.preventDefault(); const typed = parseInt(quantity.value); if (isNaN(typed) || typed < 1) { quantityError.textContent = "Enter 1 or more."; } else { quantityError.textContent = ""; items += typed; basket.textContent = \`Basket: \${items}\`; } });`],
"atlas.forms-list-catalogue":[data+`document.querySelector("#products").append(...products.map((p) => { const li = document.createElement("li"); li.textContent = \`\${p.name}: €\${p.price}\`; return li; }));
const c = document.querySelector("#count"); c.textContent = !products.length ? "No products yet." : products.length + (products.length > 1 ? " products" : " product");`,
data+`products.forEach(function (p) { const li = document.createElement("li"); li.append(p.name + ": €" + p.price); document.querySelector("#products").appendChild(li); });
const c = document.querySelector("#count"); if (products.length == 0) c.textContent = "No products yet."; else if (products.length == 1) c.textContent = "1 product"; else c.textContent = products.length + " products";`,
data+`document.querySelector("#products").innerHTML = products.map((p) => "<li>" + p.name + ": €" + p.price + "</li>").join("");`],
"atlas.forms-list-search":[data+q("search","category","count")+`const list = document.querySelector("#products");
const show = () => { const w = search.value.trim().toLowerCase(); const c = category.value; let n = 0; list.textContent = "";
 for (const { name, price, category: k } of products) { if (!name.toLowerCase().includes(w)) continue; if (c !== "all" && c !== k) continue; n++; const li = document.createElement("li"); li.textContent = \`\${name}: €\${price}\`; list.append(li); }
 count.textContent = n ? \`\${n} of \${products.length} products\` : "No product matches."; };
search.addEventListener("input", show); category.addEventListener("input", show); category.addEventListener("change", show); show();`,
data+q("search","category","count")+`const list = document.querySelector("#products");
function show() { while (list.firstChild) { list.removeChild(list.firstChild); }
 const f = products.filter((p) => p.name.toLowerCase().includes(search.value.trim().toLowerCase()) && (category.value === "all" || p.category === category.value));
 f.forEach((p) => { const li = document.createElement("li"); li.textContent = p.name + ": €" + p.price; list.append(li); });
 count.textContent = f.length ? f.length + " of " + products.length + " products" : "No product matches."; }
search.addEventListener("input", show); category.addEventListener("change", show); show();`],
"atlas.forms-list-sorting":[data+q("order","available","cheapest")+`const list = document.querySelector("#products");
function show() { let s = [...products]; if (available.checked) { s = s.filter((p) => p.stock > 0); }
 if (s.length) { const b = s.reduce((a, p) => (p.price < a.price ? p : a)); cheapest.textContent = \`Cheapest: \${b.name}, €\${b.price}\`; } else { cheapest.textContent = "Nothing in stock."; }
 if (order.value === "cheap") s.sort((a, b) => a.price - b.price); if (order.value === "expensive") s.sort((a, b) => b.price - a.price); if (order.value === "name") s.sort((a, b) => a.name.localeCompare(b.name));
 list.replaceChildren(...s.map((p) => { const li = document.createElement("li"); li.textContent = p.name + ": €" + p.price; return li; })); }
order.addEventListener("change", show); available.addEventListener("change", show); show();`,
data+q("order","available","cheapest")+`const list = document.querySelector("#products");
function show() { let s = products.slice(); if (available.checked) { s = s.filter((p) => p.stock > 0); }
 if (order.value === "cheap") s.sort((a, b) => a.price - b.price); if (order.value === "expensive") s.sort((a, b) => a.price - b.price).reverse(); if (order.value === "name") s.sort((a, b) => (a.name > b.name ? 1 : -1));
 list.replaceChildren(); s.forEach((p) => { const li = document.createElement("li"); li.textContent = p.name + ": €" + p.price; list.append(li); });
 let low = Math.min(...s.map((p) => p.price)); const b = s.find((p) => p.price === low); cheapest.textContent = b ? "Cheapest: " + b.name + ", €" + b.price : "Nothing in stock."; }
order.addEventListener("change", show); available.addEventListener("change", show); show();`],
"atlas.forms-list-cart":[`let items = JSON.parse(document.querySelector("#shop-data").textContent);\n`+q("cart","total")+`
function show() { cart.replaceChildren(); items.forEach((item, i) => { const li = document.createElement("li"); li.textContent = \`\${item.name} x\${item.quantity}: €\${item.price * item.quantity}\`;
 const a = document.createElement("button"); a.textContent = \`Add \${item.name}\`; a.addEventListener("click", () => { items[i].quantity++; show(); });
 const r = document.createElement("button"); r.textContent = \`Remove \${item.name}\`; r.addEventListener("click", () => { items[i].quantity--; if (items[i].quantity === 0) { items.splice(i, 1); } show(); });
 li.append(a, r); cart.append(li); });
 total.textContent = items.length ? \`Total: €\${items.reduce((s, x) => s + x.price * x.quantity, 0)}\` : "Your cart is empty."; } show();`,
`let items = JSON.parse(document.querySelector("#shop-data").textContent);\n`+q("cart","total")+`
function show() { cart.replaceChildren(); let t = 0; for (const item of items) { if (item.quantity <= 0) continue; t += item.price * item.quantity; const li = document.createElement("li"); li.textContent = item.name + " x" + item.quantity + ": €" + item.price * item.quantity;
 const a = document.createElement("button"); a.textContent = "Add " + item.name; a.onclick = () => { item.quantity += 1; show(); };
 const r = document.createElement("button"); r.textContent = "Remove " + item.name; r.onclick = () => { item.quantity -= 1; show(); };
 li.appendChild(a); li.appendChild(r); cart.appendChild(li); } total.textContent = t > 0 ? "Total: €" + t : "Your cart is empty."; } show();`],
"atlas.forms-list-repair":[data+q("stock","message")+`
function show() { stock.replaceChildren(); products.forEach((product) => { const li = document.createElement("li"); li.textContent = product.stock === 0 ? product.name + ": sold out" : product.name + ": " + product.stock + " left";
 if (product.stock > 0) { const b = document.createElement("button"); b.textContent = "Reserve " + product.name; b.addEventListener("click", () => { product.stock--; message.textContent = "Reserved: " + product.name; show(); }); li.append(b); } stock.append(li); }); } show();`],
"atlas.forms-list-restock":[data+q("search","order","total")+`const list = document.querySelector("#products"); let left = products.map((p) => ({ name: p.name, price: +p.price }));
function show() { const w = search.value.trim().toLowerCase(); let f = left.filter((p) => p.name.toLowerCase().includes(w)); if (order.value === "cheap") f = f.slice().sort((a, b) => a.price - b.price);
 list.replaceChildren(...f.map((p) => { const l = document.createElement("li"); l.textContent = \`\${p.name}: €\${p.price}\`; const b = document.createElement("button"); b.textContent = \`Remove \${p.name}\`; b.addEventListener("click", () => { left = left.filter((o) => o !== p); show(); }); l.append(b); return l; }));
 total.textContent = "Total: €" + left.reduce((n, p) => n + p.price, 0); }
search.addEventListener("input", show); order.addEventListener("change", show); show();`],
"atlas.forms-list-shop":[data+q("search","order","count","cart","total","empty")+`const list = document.querySelector("#products"); const qty = new Map();
const li = (text, label, act, off) => { const l = document.createElement("li"); l.textContent = text; const b = document.createElement("button"); b.textContent = label; b.disabled = off; b.addEventListener("click", () => { act(); show(); }); l.append(b); return l; };
function show() { const w = search.value.trim().toLowerCase(); const f = products.filter((p) => p.name.toLowerCase().includes(w));
 if (order.value === "cheap") f.sort((a, b) => a.price - b.price); if (order.value === "expensive") f.sort((a, b) => b.price - a.price);
 list.replaceChildren(...f.map((p) => li(\`\${p.name}: €\${p.price}\`, \`Add \${p.name}\`, () => qty.set(p, (qty.get(p) || 0) + 1), (qty.get(p) || 0) >= p.stock)));
 count.textContent = f.length === 0 ? "No product matches." : f.length === 1 ? "1 product" : f.length + " products";
 let sum = 0; cart.replaceChildren(); for (const [p, n] of qty) { sum += p.price * n; cart.append(li(\`\${p.name} x\${n}: €\${p.price * n}\`, \`Remove \${p.name}\`, () => { if (n === 1) { qty.delete(p); } else { qty.set(p, n - 1); } }, false)); }
 total.textContent = qty.size ? "Total: €" + sum : "Your cart is empty."; empty.disabled = qty.size === 0; }
search.addEventListener("input", show); order.addEventListener("change", show); empty.addEventListener("click", () => { qty.clear(); show(); }); show();`],
"atlas.forms-quality-checks":[`function check(deliveryPrice) { for (let a = 0; a <= 1000; a++) { const want = a === 0 || a >= 50 ? 0 : 5; if (deliveryPrice(a) !== want) return false; } return true; }`,
`const check = (deliveryPrice) => [[0,0],[1,5],[25,5],[49,5],[50,0],[75,0],[1000,0]].every(([a, p]) => deliveryPrice(a) === p);`,
`function check(deliveryPrice) { return deliveryPrice(0) === 0 && deliveryPrice(20) === 5 && deliveryPrice(49) === 5 && deliveryPrice(50) === 0 && deliveryPrice(200) === 0; }`],
"atlas.forms-quality-input":[q("message","orders")+`let data = null; try { data = JSON.parse(receivedText()); } catch { data = null; }
if (!Array.isArray(data)) { message.textContent = "This file cannot be read."; } else {
 const ok = data.filter((o) => o && typeof o === "object" && typeof o.name === "string" && o.name.trim() && Number.isInteger(o.quantity) && o.quantity >= 1 && o.quantity <= 20);
 ok.forEach((o) => { const li = document.createElement("li"); li.textContent = \`\${o.name} x\${o.quantity}\`; orders.append(li); });
 message.textContent = \`\${ok.length} accepted, \${data.length - ok.length} refused\`; }`,
q("message","orders")+`let data = null; try { data = JSON.parse(receivedText()); } catch (e) { data = null; }
if (!Array.isArray(data)) { message.textContent = "This file cannot be read."; } else { let a = 0;
 for (const o of data) { if (typeof o === "object" && o !== null && !Array.isArray(o) && typeof o.name === "string" && o.name.trim() !== "" && Number.isInteger(o.quantity) && o.quantity >= 1 && o.quantity <= 20) { a++; const li = document.createElement("li"); li.textContent = o.name.trim() + " x" + o.quantity; orders.append(li); } }
 message.textContent = a + " accepted, " + (data.length - a) + " refused"; }`],
"atlas.forms-quality-links":[`function canOpen(address) { return /^https:\\/\\/([a-z0-9-]+\\.)*harborpine\\.example([/?#]|$)/i.test(address); }`,
`function canOpen(address) { const a = address.toLowerCase(); if (!a.startsWith("https://")) return false; const host = a.slice(8).split("/")[0].split("?")[0].split("#")[0]; if (!/^[a-z0-9.-]+$/.test(host)) return false; return host === "harborpine.example" || host.endsWith(".harborpine.example"); }`],
"atlas.forms-quality-privacy":[`function forSupport({ name, city, email }) { return { name, city, email: email[0] + "***@" + email.split("@")[1] }; }`,
`function forSupport(customer) { const parts = customer.email.split("@"); return { name: customer.name, city: customer.city, email: parts[0].charAt(0) + "***@" + parts[1] }; }`,
`const forSupport = (c) => ({ name: c.name, city: c.city, email: c.email.replace(/^(.).*@/, "$1***@") });`],
"atlas.forms-quality-speed":[q("orders")+`const cache = new Map(); for (const o of ordersOfTheDay()) { if (!cache.has(o.id)) cache.set(o.id, loadProduct(o.id)); const li = document.createElement("li"); li.textContent = \`\${cache.get(o.id).name} x\${o.quantity}\`; orders.append(li); }`,
q("orders")+`const day = ordersOfTheDay(); const ids = [...new Set(day.map((o) => o.id))]; const p = {}; ids.forEach((id) => { p[id] = loadProduct(id); }); day.forEach((o) => { const li = document.createElement("li"); li.textContent = p[o.id].name + " x" + o.quantity; orders.appendChild(li); });`],
"atlas.forms-quality-import":[q("message","orders","refused","total")+`const cache = new Map(); const get = (id) => { if (!cache.has(id)) cache.set(id, loadProduct(id)); return cache.get(id); };
const add = (l, t) => { const li = document.createElement("li"); li.textContent = t; l.append(li); };
let lines; try { lines = JSON.parse(receivedText()); } catch (e) { lines = undefined; }
if (!Array.isArray(lines)) { message.textContent = "This file cannot be read."; total.textContent = "Total: €0"; } else { let a = 0, r = 0, s = 0;
 lines.forEach((l, i) => { if (!l || typeof l !== "object" || typeof l.id !== "string" || !Number.isInteger(l.quantity) || l.quantity < 1 || l.quantity > 20) { r++; add(refused, \`Line \${i + 1}: wrong format\`); return; }
 const p = get(l.id); if (!p) { r++; add(refused, \`Line \${i + 1}: unknown product\`); return; } a++; s += p.price * l.quantity; add(orders, \`\${p.name} x\${l.quantity} for \${l.email[0]}***@\${l.email.split("@")[1]}\`); });
 message.textContent = \`\${a} accepted, \${r} refused\`; total.textContent = \`Total: €\${s}\`; }`],
"atlas.forms-server-states":[q("status","products")+li+`askServer("/products", (code, data) => { if (code === 200 && data.length > 0) { products.append(...data.map((p) => li(\`\${p.name}: €\${p.price}\`))); status.textContent = \`Products: \${data.length}\`; } else if (code === 200) { status.textContent = "No product for now."; } else { status.textContent = "The shop is not available. Try again later."; } });\nstatus.textContent = "Loading…";`],
"atlas.forms-server-retry":[q("status","products","retry")+li+`let left = 3; const load = () => { left--; status.textContent = "Loading…"; retry.disabled = true; askServer("/products", (code, data) => { if (code === 200) { products.replaceChildren(...data.map((p) => li(p.name + ": €" + p.price))); status.textContent = "Products: " + data.length; } else if (left === 0) { status.textContent = "The shop is closed. Please call us."; } else { status.textContent = "The shop did not answer."; retry.disabled = false; } }); }; retry.addEventListener("click", () => load()); load();`],
"atlas.forms-server-once":[q("status","quantity","send")+`let order = null; send.addEventListener("click", () => { if (!order) { order = { key: newKey(), quantity: Number(quantity.value) }; } status.textContent = "Sending…"; quantity.disabled = true; send.disabled = true; sendOrder(order, (code) => { send.disabled = false; if (code !== 200) { status.textContent = "No confirmation. Send it again: it will count once."; return; } order = null; quantity.disabled = false; status.textContent = "Order confirmed."; }); });`,
q("status","quantity","send")+`let key = newKey(); send.addEventListener("click", () => { const n = parseInt(quantity.value); status.textContent = "Sending…"; quantity.disabled = true; send.disabled = true; sendOrder({ quantity: n, key }, (code) => { if (code === 200) { key = newKey(); quantity.disabled = false; status.textContent = "Order confirmed."; } else { status.textContent = "No confirmation. Send it again: it will count once."; } send.disabled = false; }); });`],
"atlas.forms-server-latest":[q("status","search","results")+li+`let wanted = ""; let n = 0; search.addEventListener("input", (event) => { const text = event.target.value.trim(); const id = ++n; results.textContent = ""; if (!text) { status.textContent = "Type a product name."; return; } status.textContent = "Searching…"; askServer(\`/search?q=\${text}\`, (code, names) => { if (id === n) { results.replaceChildren(...names.map(li)); status.textContent = \`Results: \${names.length}\`; } }); });`,
q("status","search","results")+li+`search.addEventListener("input", () => { const text = search.value.trim(); results.replaceChildren(); if (!text) { status.textContent = "Type a product name."; return; } status.textContent = "Searching…"; askServer("/search?q=" + text, (code, names) => { if (search.value.trim() !== text) return; results.replaceChildren(...names.map((x) => li(x))); status.textContent = "Results: " + names.length; }); });`],
"atlas.forms-server-order":[q("status","product","retry","quantity","total","send")+`const key = newKey(); let item = null; let sending = false; const count = () => Number(quantity.value); const good = () => Number.isInteger(count()) && count() >= 1 && count() <= 20;
const draw = () => { if (!item) return; total.textContent = good() ? \`Total: €\${item.price * count()}\` : "Total: –"; send.disabled = sending || !good(); };
const load = () => { status.textContent = "Loading…"; retry.disabled = true; askServer("/product", (code, data) => { if (code === 200) { item = data; product.textContent = \`\${data.name}: €\${data.price}\`; status.textContent = "Ready to order."; draw(); } else { status.textContent = "The shop did not answer."; retry.disabled = false; } }); };
retry.addEventListener("click", load); quantity.addEventListener("input", draw); send.addEventListener("click", () => { sending = true; quantity.disabled = true; status.textContent = "Sending…"; draw(); sendOrder({ key, quantity: count() }, (code) => { if (code === 200) { status.textContent = "Order confirmed. Thank you!"; } else { sending = false; status.textContent = "No confirmation. Send it again: it will count once."; draw(); } }); }); load();`],
"atlas.forms-measure-events":[q("status","quantity","add","order")+`let basket = 0; add.addEventListener("click", () => { const n = Number(quantity.value); if (Number.isInteger(n) && n >= 1) { record("added", { quantity: n }); basket += n; status.textContent = "Basket: " + basket; } else { status.textContent = "Choose 1 lamp or more."; } });
order.addEventListener("click", () => { if (!basket) { status.textContent = "Your basket is empty."; return; } record("ordered", { quantity: basket }); status.textContent = "Thank you! Lamps ordered: " + basket; basket = 0; }); record("page_opened", {});`],
"atlas.forms-measure-consent":[q("status","look","order","accept","refuse")+`let ok = null; let queue = []; status.textContent = "May we measure your visit?"; const measure = (n) => { if (ok) { record(n, {}); } else if (ok === null) { queue = [...queue, n]; } };
look.addEventListener("click", () => measure("looked")); order.addEventListener("click", () => measure("ordered")); accept.addEventListener("click", () => { ok = true; queue.forEach((n) => record(n, {})); queue = []; status.textContent = "Thank you. Your visit is measured."; }); refuse.addEventListener("click", () => { ok = false; queue = []; status.textContent = "Nothing is measured."; });`],
"atlas.forms-measure-funnel":[q("status","steps")+li+`const e = readEvents(); const n = (s) => e.filter((x) => x.step === s).map((x) => x.visitor).filter((v, i, a) => a.indexOf(v) === i).length; const s = n("seen"), a = n("added"), o = n("ordered"); const r1 = s ? Math.round(a / s * 100) : 0; const r2 = a ? Math.round(o * 100 / a) : 0;
steps.append(li(\`Seen: \${s}\`), li(\`Added: \${a} (\${r1}%)\`), li(\`Ordered: \${o} (\${r2}%)\`)); status.textContent = !s ? "No visitor yet." : \`Look first at: \${r2 < r1 ? "Ordered" : "Added"}\`;`,
q("status","steps")+li+`const e = readEvents(); const n = (s) => { const known = {}; let t = 0; for (const x of e) { if (x.step === s && !known[x.visitor]) { known[x.visitor] = true; t++; } } return t; }; const s = n("seen"), a = n("added"), o = n("ordered"); const r1 = s ? a / s : 0; const r2 = a ? o / a : 0;
steps.append(li(\`Seen: \${s}\`), li(\`Added: \${a} (\${Math.round(r1 * 100)}%)\`), li(\`Ordered: \${o} (\${Math.round(r2 * 100)}%)\`)); status.textContent = !s ? "No visitor yet." : \`Look first at: \${r2 < r1 ? "Ordered" : "Added"}\`;`],
"atlas.forms-measure-split":[q("order")+`const seen = {}, bought = {}; let now = null; onVisitor((v) => { now = v; const version = v % 2 ? "B" : "A"; order.textContent = version === "A" ? "Order now" : "Get my lamp"; if (!seen[v]) { seen[v] = true; record("seen", { version }); } }); order.addEventListener("click", () => { if (now !== null && !bought[now]) { bought[now] = true; record("ordered", { version: now % 2 ? "B" : "A" }); } });`],
"atlas.forms-measure-links":[`const tidy = (t) => t.trim().toLowerCase().replaceAll("_", " ").split(" ").filter((w) => w).join("-"); const good = "abcdefghijklmnopqrstuvwxyz-0123456789"; function campaignLink(address, source, medium, campaign) { const n = [source, medium, campaign].map(tidy); if (n.some((x) => !x || !Array.from(x).every((c) => good.includes(c)))) { return ""; } const at = address.includes("#") ? address.indexOf("#") : address.length; const start = address.slice(0, at); return start + (start.includes("?") ? "&" : "?") + \`utm_source=\${n[0]}&utm_medium=\${n[1]}&utm_campaign=\${n[2]}\` + address.slice(at); }`],
"atlas.forms-measure-report":[q("needed","results","decision")+li+`const rows = readVisits().filter((v) => !v.staff); const uniq = (l) => l.map((v) => v.visitor).filter((v, i, a) => a.indexOf(v) === i).length;
const get = (x) => { const mine = rows.filter((v) => v.version === x); const people = uniq(mine), orders = uniq(mine.filter((v) => v.ordered)); return { people, orders, rate: people ? orders * 100 / people : 0 }; };
const a = get("A"), b = get("B"); results.append(li(\`A: \${a.orders} orders from \${a.people} visitors (\${a.rate.toFixed(1)}%)\`), li(\`B: \${b.orders} orders from \${b.people} visitors (\${b.rate.toFixed(1)}%)\`));
const show = () => { const n = Number(needed.value); const d = b.rate - a.rate; decision.textContent = !Number.isInteger(n) || n < 1 ? "Enter a whole number, 1 or more." : Math.min(a.people, b.people) < n ? \`Too early to decide: \${n} visitors needed in each version.\` : Math.abs(d) < 2 ? "No clear difference: keep version A." : d > 0 ? \`Choose version B: +\${d.toFixed(1)} points.\` : \`Keep version A: B is \${(-d).toFixed(1)} points lower.\`; }; needed.addEventListener("input", show); show();`,
q("needed","results","decision")+li+`const rows = readVisits().filter((v) => !v.staff); const uniq = (l) => l.map((v) => v.visitor).filter((v, i, a) => a.indexOf(v) === i).length;
const get = (x) => { const mine = rows.filter((v) => v.version === x); const people = uniq(mine), orders = uniq(mine.filter((v) => v.ordered)); return { people, orders, rate: people ? orders / people : 0 }; };
const a = get("A"), b = get("B"); results.append(li(\`A: \${a.orders} orders from \${a.people} visitors (\${(a.rate * 100).toFixed(1)}%)\`), li(\`B: \${b.orders} orders from \${b.people} visitors (\${(b.rate * 100).toFixed(1)}%)\`));
const show = () => { const n = Number(needed.value); const d = (b.rate - a.rate) * 100; decision.textContent = !Number.isInteger(n) || n < 1 ? "Enter a whole number, 1 or more." : Math.min(a.people, b.people) < n ? \`Too early to decide: \${n} visitors needed in each version.\` : Math.abs(d) < 2 ? "No clear difference: keep version A." : d > 0 ? \`Choose version B: +\${d.toFixed(1)} points.\` : \`Keep version A: B is \${(-d).toFixed(1)} points lower.\`; }; needed.addEventListener("input", show); show();`],
  "atlas.forms-case-delivery": [
li + `const file = readLimits(), today = file.today, limits = file.limits;
const $ = (id) => document.querySelector("#" + id);
const est = (r, p) => r.result * 1 - r.new_result * (p / 100);
const draw = () => {
  const p = parseFloat($("leave").value);
  if (Number.isNaN(p) || p < 0 || p > 100) { $("advice").textContent = "Enter a percentage from 0 to 100."; return; }
  $("limits").textContent = "";
  limits.forEach((r) => { $("limits").append(li(\`Free from €\${r.limit}: €\${Math.round(est(r, p))}\`)); });
  const winner = [...limits].sort((a, b) => est(b, p) - est(a, p))[0];
  const now = limits.filter((r) => r.limit === today)[0];
  $("advice").textContent = winner.limit === today ? \`Keep today's limit: €\${today}.\` : \`Choose €\${winner.limit}: €\${Math.round(est(winner, p) - est(now, p))} more than today.\`;
};
$("leave").addEventListener("input", draw);
draw();` ],
"atlas.forms-access-questions": [`const pairs = [["q1", "a1"], ["q2", "a2"], ["q3", "a3"]].map((ids) => ids.map((id) => document.getElementById(id)));
let current = null;
const paint = () => pairs.forEach((pair, i) => { pair[1].hidden = i !== current; pair[0].setAttribute("aria-expanded", i === current); });
pairs.forEach((pair, i) => pair[0].addEventListener("click", () => { current = current === i ? null : i; paint(); }));`],
"atlas.forms-access-results": [data + `const $ = (id) => document.getElementById(id);
for (const p of products) { const li = document.createElement("li"); li.textContent = \`\${p.name}: €\${p.price}\`; p.li = li; $("products").append(li); }
$("stock").addEventListener("click", () => {
  const on = $("stock").getAttribute("aria-pressed") !== "true";
  $("stock").setAttribute("aria-pressed", on);
  const shown = on ? products.filter((p) => p.stock > 0) : products;
  $("products").replaceChildren(...shown.map((p) => p.li));
  $("found").textContent = shown.length ? \`\${shown.length} product\${shown.length > 1 ? "s" : ""}\` : "No product in stock.";
});`],
"atlas.forms-access-removal": [`let rows = JSON.parse(document.querySelector("#shop-data").textContent).map((name) => {
  const li = document.createElement("li"), button = document.createElement("button"), row = { li, button };
  button.textContent = "Remove"; button.setAttribute("aria-label", \`Remove \${name}\`);
  li.append(\`\${name} \`, button);
  document.querySelector("#basket").append(li);
  button.addEventListener("click", () => {
    const at = rows.indexOf(row);
    const next = rows[at + 1] || rows[at - 1];
    rows = rows.filter((r) => r !== row);
    li.remove();
    document.querySelector("#news").textContent = \`\${name} removed.\`;
    (next ? next.button : document.querySelector("#title")).focus();
  });
  return row;
});`],
"atlas.forms-access-tabs": [`const names = ["About", "Size", "Care"];
const tab = (n) => document.querySelector("#tab" + n), panel = (n) => document.querySelector("#" + n.toLowerCase());
function open(name) { for (const n of names) { const on = n === name; tab(n).setAttribute("aria-selected", on); tab(n).setAttribute("tabindex", on ? 0 : -1); panel(n).hidden = !on; } }
names.forEach((name, i) => {
  tab(name).addEventListener("click", () => open(name));
  tab(name).addEventListener("keydown", (event) => {
    const to = { ArrowRight: names[i + 1] || names[0], ArrowLeft: names[i - 1] || names[2], Home: names[0], End: names[2] }[event.key];
    if (!to) return;
    event.preventDefault();
    open(to);
    tab(to).focus();
  });
});
open("About");`],
"atlas.forms-access-dialog": [q("title", "basket", "empty", "confirm", "keep", "yes", "news") + `const hide = (next) => { confirm.hidden = true; next.focus(); };
empty.addEventListener("click", () => { confirm.hidden = false; keep.focus(); });
keep.addEventListener("click", () => hide(empty));
keep.addEventListener("keydown", (e) => { if (e.key === "Escape") hide(empty); });
yes.addEventListener("keydown", (e) => { if (e.key === "Escape") hide(empty); });
yes.addEventListener("click", () => { basket.textContent = ""; news.textContent = "Your basket is empty."; hide(title); empty.disabled = true; });`],
"atlas.forms-access-repair": [`const $ = (id) => document.getElementById(id);
const prices = { natural: 49, black: 55, blue: 59 };
const ids = Object.keys(prices);
ids.forEach((id) => {
  $(id).setAttribute("aria-pressed", "false");
  $(id).addEventListener("click", () => {
    ids.forEach((other) => { $(other).setAttribute("aria-pressed", other === id); $(other).classList.toggle("chosen", other === id); });
    $("price").textContent = $("news").textContent = \`\${$(id).textContent}: €\${prices[id]}\`;
  });
});
const guide = (open) => { $("guide").hidden = !open; $("guideButton").setAttribute("aria-expanded", open); $("guideButton").focus(); };
$("guideButton").addEventListener("click", () => guide($("guide").hidden));
$("close").addEventListener("click", () => guide(false));
$("guide").addEventListener("keydown", (e) => { if (e.key === "Escape") guide(false); });`],
"atlas.forms-access-saved": [data + `const $ = (id) => document.getElementById(id);
let on = false;
const rows = products.map((p) => {
  const li = document.createElement("li"), button = document.createElement("button");
  button.textContent = "×";
  button.setAttribute("aria-label", \`Remove \${p.name}\`);
  li.append(\`\${p.name}: €\${p.price} \`, button);
  return { p, li, button };
});
const visible = () => rows.filter((row) => !on || row.p.stock > 0);
function refresh() {
  const now = visible();
  $("saved").replaceChildren(...now.map((row) => row.li));
  return $("count").textContent = now.length ? \`\${now.length} product\${now.length > 1 ? "s" : ""} shown.\` : "No product shown.";
}
for (const row of rows) row.button.addEventListener("click", () => {
  const before = visible(), at = before.indexOf(row), next = before[at + 1] || before[at - 1];
  rows.splice(rows.indexOf(row), 1);
  $("news").textContent = \`\${row.p.name} removed. \${refresh()}\`;
  (next ? next.button : $("title")).focus();
});
$("filter").addEventListener("click", () => { on = !on; $("filter").setAttribute("aria-pressed", on); $("news").textContent = refresh(); });
refresh();`],
"atlas.forms-access-basket": [data + `const $ = (id) => document.getElementById(id);
let rows = [];
const say = (t) => { $("news").textContent = t; };
const make = (text, name, onclick) => { const b = document.createElement("button"); b.textContent = text; b.setAttribute("aria-label", \`\${text} \${name}\`); b.addEventListener("click", onclick); return b; };
function refresh() {
  let sum = 0;
  rows.forEach((row) => { sum += row.p.price * row.n; row.words.textContent = \`\${row.p.name} × \${row.n} \`; });
  $("total").textContent = rows.length ? \`Total: €\${sum}\` : "Your basket is empty.";
  $("empty").hidden = rows.length === 0;
}
for (const p of products) {
  const li = document.createElement("li");
  li.append(\`\${p.name}: €\${p.price} \`, make("Add", p.name, () => {
    if (!rows.some((r) => r.p === p)) {
      const line = document.createElement("li"), words = document.createElement("span");
      const remove = make("Remove", p.name, () => {
        const at = rows.findIndex((r) => r.p === p), next = rows[at + 1] || rows[at - 1];
        rows = rows.filter((r) => r.p !== p); line.remove(); refresh(); say(\`\${p.name} removed.\`);
        (next ? next.remove : $("title")).focus();
      });
      line.append(words, remove);
      rows.push({ p, n: 0, words, remove });
      $("basket").append(line);
    }
    rows.find((r) => r.p === p).n += 1; refresh(); say(\`\${p.name} added.\`);
  }));
  $("products").append(li);
}
const close = (next) => { $("confirm").hidden = true; next.focus(); };
$("empty").addEventListener("click", () => { $("confirm").hidden = false; $("keep").focus(); });
$("keep").addEventListener("click", () => close($("empty")));
$("confirm").addEventListener("keydown", (e) => { if (e.key === "Escape") close($("empty")); });
$("yes").addEventListener("click", () => { rows = []; $("basket").replaceChildren(); refresh(); say("Basket emptied."); close($("title")); });
$("deliveryButton").addEventListener("click", () => { $("delivery").hidden = !$("delivery").hidden; $("deliveryButton").setAttribute("aria-expanded", !$("delivery").hidden); });
refresh();`],
// Module 11: other ways to repair, and other methods.
"atlas.forms-debug-guilty":[`const all = nightOrders();
const breaks = (list) => { try { exportOrders(list); return false; } catch { return true; } };
const find = (list) => {
  if (list.length === 1) return list[0];
  const half = Math.ceil(list.length / 2), left = list.slice(0, half);
  return find(breaks(left) ? left : list.slice(half));
};
document.querySelector("#answer").textContent = breaks(all) ? \`Order \${find(all)} stops the export.\` : "The export works.";`,
`let low = 0;
let high = nightOrders().length;
const list = nightOrders();
function ok(from, to) { try { exportOrders(list.slice(from, to)); return true; } catch (e) { return false; } }
const text = document.querySelector("#answer");
if (ok(low, high)) { text.textContent = "The export works."; }
else {
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    if (ok(low, middle)) { low = middle; }
    if (!ok(low, middle) && middle > low) { high = middle; }
  }
  text.textContent = "Order " + list[low] + " stops the export.";
}`],
"atlas.forms-debug-trace":[`const { start, lines } = stockJournal();
const sign = { sale: -1, return: 1, delivery: 1 };
const wrong = lines.map((line, i) => ({ ...line, n: i + 1, want: (i ? lines[i - 1].stock : start) + sign[line.kind] * line.quantity })).filter((line) => line.stock !== line.want);
const [first] = wrong;
document.querySelector("#first").textContent = first ? \`Line \${first.n} (\${first.kind}): \${first.stock} written, \${first.want} expected.\` : "No mistake.";
document.querySelector("#cause").textContent = !first ? "Nothing to repair." : wrong.every((line) => line.kind === first.kind) ? \`All mistakes: \${first.kind}\` : "Several kinds of mistakes.";`,
`const journal = stockJournal();
let last = journal.start, one = null, several = false;
document.querySelector("#first").textContent = "No mistake.";
document.querySelector("#cause").textContent = "Nothing to repair.";
for (let i = 0; i < journal.lines.length; i++) {
  const row = journal.lines[i];
  let good = last;
  if (row.kind === "sale") { good -= row.quantity; } else { good += row.quantity; }
  last = row.stock;
  if (good === row.stock) continue;
  if (one === null) { one = row.kind; document.querySelector("#first").textContent = "Line " + (i + 1) + " (" + row.kind + "): " + row.stock + " written, " + good + " expected."; }
  if (one !== row.kind) several = true;
  document.querySelector("#cause").textContent = several ? "Several kinds of mistakes." : "All mistakes: " + one;
}`],
"atlas.forms-debug-shared":[`const list = document.querySelector("#prices");
const real = readProducts();
let order = real, factor = 1;
const draw = () => list.replaceChildren(...order.map((p) => { const li = document.createElement("li"); li.textContent = \`\${p.name}: €\${(p.price * factor).toFixed(2)}\`; return li; }));
const on = (id, change) => document.getElementById(id).addEventListener("click", () => { change(); draw(); });
on("cheap", () => { order = [...real].sort((a, b) => a.price - b.price); });
on("shop", () => { order = real; });
on("offer", () => { factor = 0.9; });
on("normal", () => { factor = 1; });
draw();`,
`const list = document.querySelector("#prices");
let cheap = false, off = false;
function draw() {
  const products = readProducts().map(function (p) { return { name: p.name, price: off ? p.price - p.price * 10 / 100 : p.price }; });
  if (cheap) { products.sort(function (a, b) { return a.price - b.price; }); }
  list.textContent = "";
  for (const p of products) { const line = document.createElement("li"); line.textContent = p.name + ": €" + p.price.toFixed(2); list.append(line); }
}
document.querySelector("#cheap").addEventListener("click", function () { cheap = true; draw(); });
document.querySelector("#shop").addEventListener("click", function () { cheap = false; draw(); });
document.querySelector("#offer").addEventListener("click", function () { off = true; draw(); });
document.querySelector("#normal").addEventListener("click", function () { off = false; draw(); });
draw();`],
"atlas.forms-debug-twice":[q("quantity","total","orders","more","less","send")+li+`let n = 1; const price = lampPrice();
const draw = () => { quantity.textContent = \`Quantity: \${n}\`; total.textContent = \`Total: €\${n * price}\`; };
more.addEventListener("click", () => { n = Math.min(10, n + 1); draw(); });
less.addEventListener("click", () => { n = Math.max(1, n - 1); draw(); });
send.addEventListener("click", () => { orders.append(li(\`\${n} lamp\${n > 1 ? "s" : ""} ordered\`)); n = 1; draw(); });
draw();`,
`const price = lampPrice();
let quantity = 1;
let ready = false;
function draw() {
  document.querySelector("#quantity").textContent = "Quantity: " + quantity;
  document.querySelector("#total").textContent = "Total: €" + price * quantity;
  if (ready) { return; }
  ready = true;
  document.querySelector("#more").addEventListener("click", function () { if (quantity < 10) { quantity++; } draw(); });
  document.querySelector("#less").addEventListener("click", function () { if (quantity > 1) { quantity--; } draw(); });
  document.querySelector("#send").addEventListener("click", function () {
    const line = document.createElement("li");
    line.textContent = quantity === 1 ? "1 lamp ordered" : quantity + " lamps ordered";
    document.querySelector("#orders").append(line);
    quantity = 1;
    draw();
  });
}
draw();`],
"atlas.forms-debug-cases":[q("email","answer","find")+`const key = (t) => t.trim().toLowerCase();
find.addEventListener("click", () => {
  const who = readCustomers().find((c) => key(c.email) === key(email.value));
  const n = who?.orders?.length ?? 0;
  answer.textContent = who ? \`\${who.name}: \${n} order\${n === 1 ? "" : "s"}\` : "No customer with this address.";
});`,
`const known = {};
for (const c of readCustomers()) { known[c.email.toUpperCase().trim()] = c; }
document.querySelector("#find").addEventListener("click", function () {
  const c = known[document.querySelector("#email").value.toUpperCase().trim()];
  const answer = document.querySelector("#answer");
  if (c === undefined) { answer.textContent = "No customer with this address."; return; }
  const orders = c.orders || [];
  answer.textContent = c.name + ": " + orders.length + (orders.length === 1 ? " order" : " orders");
});`],
"atlas.forms-debug-version":[`const last = lastVersion();
let low = 1, high = last + 1;
while (low < high) {
  const mid = Math.floor((low + high) / 2);
  if (mid <= last && priceIsRight(mid)) { low = mid + 1; } else { high = mid; }
}
document.querySelector("#answer").textContent = low > last ? "The price is right in all versions." : \`Version \${low} broke the price.\`;`,
`const last = lastVersion();
let step = 1;
while (step < last) { step = step * 2; }
let right = 0;
while (step >= 1) {
  if (right + step <= last && priceIsRight(right + step)) { right = right + step; }
  step = Math.floor(step / 2);
}
const answer = document.querySelector("#answer");
if (right === last) { answer.textContent = "The price is right in all versions."; }
else { answer.textContent = "Version " + (right + 1) + " broke the price."; }`],
"atlas.forms-debug-payments":[`const all = readPayments();
const wrong = all.filter((p) => p.price !== p.received);
const right = all.filter((p) => p.price === p.received);
const has = (value) => (p) => p.country === value || p.delivery === value;
const values = wrong.length ? [wrong[0].country, wrong[0].delivery] : [];
const cause = values.find((v) => wrong.every(has(v)) && !right.some(has(v)));
document.querySelector("#first").textContent = wrong.length ? \`Order \${wrong[0].order}: €\${wrong[0].price} expected, €\${wrong[0].received} received.\` : "All payments are right.";
document.querySelector("#cause").textContent = !wrong.length ? "Nothing to repair." : cause ? \`Look at: \${cause}\` : "No single cause.";`,
`const counts = {};
let bad = 0;
let text = "All payments are right.";
for (const p of readPayments()) {
  const isBad = p.price !== p.received;
  if (isBad) {
    bad = bad + 1;
    if (bad === 1) { text = "Order " + p.order + ": €" + p.price + " expected, €" + p.received + " received."; }
  }
  for (const value of [p.country, p.delivery]) {
    if (counts[value] === undefined) { counts[value] = { all: 0, bad: 0 }; }
    counts[value].all++;
    if (isBad) { counts[value].bad++; }
  }
}
let cause = bad === 0 ? "Nothing to repair." : "No single cause.";
for (const value of Object.keys(counts)) {
  if (bad > 0 && counts[value].bad === bad && counts[value].all === bad) { cause = "Look at: " + value; }
}
document.querySelector("#first").textContent = text;
document.querySelector("#cause").textContent = cause;`],
"atlas.forms-debug-members":[q("number","card","prices","show","visit","member","normal")+li+`const people = readMembers(), products = readProducts();
let who = null;
const say = () => { card.textContent = who ? \`\${who.name}: \${who.points} points\` : "No member with this number."; };
const draw = (off) => prices.replaceChildren(...products.map((p) => li(\`\${p.name}: €\${p.price - off}\`)));
show.addEventListener("click", () => { who = people.find((p) => p.number === number.value) || null; say(); });
visit.addEventListener("click", () => { if (who) { who.points += 10; say(); } });
member.addEventListener("click", () => draw(5));
normal.addEventListener("click", () => draw(0));
draw(0);`,
`const points = {}, names = {};
for (const m of readMembers()) { points[m.number] = m.points; names[m.number] = m.name; }
let shown = null;
function write() { document.querySelector("#card").textContent = names[shown] + ": " + points[shown] + " points"; }
document.querySelector("#show").addEventListener("click", function () {
  const typed = document.querySelector("#number").value;
  shown = names[typed] === undefined ? null : typed;
  if (shown === null) { document.querySelector("#card").textContent = "No member with this number."; } else { write(); }
});
document.querySelector("#visit").addEventListener("click", function () {
  if (shown === null) { return; }
  points[shown] = points[shown] + 10;
  write();
});
function draw(products) {
  const list = document.querySelector("#prices");
  list.replaceChildren();
  for (const p of products) {
    const line = document.createElement("li");
    line.textContent = p.name + ": €" + p.price;
    list.append(line);
  }
}
document.querySelector("#member").addEventListener("click", function () {
  draw(readProducts().map(function (p) { return { name: p.name, price: p.price - 5 }; }));
});
document.querySelector("#normal").addEventListener("click", function () { draw(readProducts()); });
draw(readProducts());`],
"atlas.forms-debug-stock":[`const $ = (id) => document.getElementById(id);
const room = stockRoom().map((p) => [p.name, +p.stock]);
$("products").addEventListener("click", (e) => { if (e.target.tagName === "BUTTON") $("ordered").textContent = "Ordered: " + e.target.textContent.slice(6); });
const draw = (most) => {
  const few = room.filter((p) => p[1] <= most).sort((a, b) => a[1] - b[1]);
  $("products").replaceChildren(...few.map((p) => { const li = document.createElement("li"), b = document.createElement("button"); b.textContent = \`Order \${p[0]}\`; li.append(\`\${p[0]}: \${p[1]} left\`, b); return li; }));
  $("sum").textContent = \`Left in all: \${few.reduce((n, p) => n + p[1], 0)}\`;
  $("message").textContent = few.length ? "" : "Nothing to order.";
};
$("show").addEventListener("click", () => draw(+$("limit").value));
draw(10);`],
"atlas.forms-debug-monday":[`const $ = (id) => document.getElementById(id);
let basket = [], coupon = false;
function draw() {
  const sum = basket.reduce((n, i) => n + i.quantity * priceOf(i.name), 0);
  $("basket").replaceChildren(...basket.map((i) => {
    const line = document.createElement("li"), b = document.createElement("button");
    line.textContent = \`\${i.name} x\${i.quantity}: €\${i.quantity * priceOf(i.name)}\`;
    b.textContent = \`Remove \${i.name}\`;
    b.addEventListener("click", () => { basket = basket.filter((o) => o !== i); draw(); });
    line.append(b);
    return line;
  }));
  const fee = sum > 0 && sum < 50 ? 5 : 0;
  $("delivery").textContent = \`Delivery: €\${fee}\`;
  $("total").textContent = \`Total: €\${(sum - (coupon ? sum / 10 : 0) + fee).toFixed(2)}\`;
  $("send").disabled = !basket.length;
}
$("add").addEventListener("click", () => {
  const name = $("product").value, more = parseInt($("quantity").value, 10), old = basket.find((i) => i.name === name);
  if (old) old.quantity += more; else basket = [...basket, { name, quantity: more }];
  draw();
});
$("apply").addEventListener("click", () => { if ($("code").value.trim().toUpperCase() === "WELCOME") coupon = true; draw(); });
draw();`],
  // One listener per field, on two events or on the whole form.
  "atlas.forms-checkout": [
    "const $ = (id) => document.querySelector(\"#\" + id);\nconst PRICE = 24, SHIPPING = { standard: 5, express: 12, pickup: 0 };\nlet done = false;\nconst rules = [\n  { id: \"name\", text: \"Enter your name.\", ok: (v) => v.length > 0 },\n  { id: \"email\", text: \"Enter an email like name@example.com.\", ok: (v) => { const parts = v.split(\"@\"); return parts.length === 2 && parts[0] !== \"\" && !v.includes(\" \") && parts[1].lastIndexOf(\".\") > 0 && !parts[1].endsWith(\".\"); } },\n  { id: \"address\", text: \"Enter your address.\", ok: (v) => $(\"delivery\").value === \"pickup\" || v !== \"\" }\n];\nconst show = (rule, wrong) => {\n  $(rule.id + \"-error\").textContent = wrong ? rule.text : \"\";\n  if (wrong) { $(rule.id).setAttribute(\"aria-invalid\", \"true\"); } else { $(rule.id).removeAttribute(\"aria-invalid\"); }\n};\nconst units = () => Number($(\"quantity\").value);\nconst valid = () => Number.isInteger(units()) && units() >= 1 && units() <= 10;\nconst sum = () => units() * PRICE + SHIPPING[$(\"delivery\").value] + ($(\"gift\").checked ? 3 : 0);\nconst refresh = () => {\n  $(\"total\").textContent = valid() ? `Total: €${sum()}` : \"Total: check the quantity\";\n  $(\"pay\").disabled = done || !valid();\n  $(\"address\").disabled = $(\"delivery\").value === \"pickup\";\n  if ($(\"address\").disabled) { show(rules[2], false); }\n};\nrules.forEach((rule) => { $(rule.id).addEventListener(\"input\", () => show(rule, false)); });\n[\"quantity\", \"delivery\", \"gift\"].forEach((id) => { $(id).addEventListener(\"change\", refresh); $(id).addEventListener(\"input\", refresh); });\n$(\"checkout\").addEventListener(\"submit\", (event) => {\n  event.preventDefault();\n  const wrong = rules.filter((rule) => !rule.ok($(rule.id).value.trim()));\n  rules.forEach((rule) => show(rule, wrong.includes(rule)));\n  if (wrong.length > 0) {\n    $(\"status\").textContent = \"Fix the fields above.\";\n    $(wrong[0].id).focus();\n    return;\n  }\n  done = true;\n  refresh();\n  $(\"status\").textContent = `Order placed for ${$(\"name\").value.trim()}: €${sum()}`;\n});\nrefresh();",
    "const $ = (id) => document.querySelector(\"#\" + id);\nconst PRICE = 24, SHIPPING = { standard: 5, express: 12, pickup: 0 };\nlet done = false;\nconst rules = [\n  { id: \"name\", text: \"Enter your name.\", ok: (v) => v.length > 0 },\n  { id: \"email\", text: \"Enter an email like name@example.com.\", ok: (v) => { const parts = v.split(\"@\"); return parts.length === 2 && parts[0] !== \"\" && !v.includes(\" \") && parts[1].lastIndexOf(\".\") > 0 && !parts[1].endsWith(\".\"); } },\n  { id: \"address\", text: \"Enter your address.\", ok: (v) => $(\"delivery\").value === \"pickup\" || v !== \"\" }\n];\nconst show = (rule, wrong) => {\n  $(rule.id + \"-error\").textContent = wrong ? rule.text : \"\";\n  if (wrong) { $(rule.id).setAttribute(\"aria-invalid\", \"true\"); } else { $(rule.id).setAttribute(\"aria-invalid\", \"false\"); }\n};\nconst units = () => Number($(\"quantity\").value);\nconst valid = () => Number.isInteger(units()) && units() >= 1 && units() <= 10;\nconst sum = () => units() * PRICE + SHIPPING[$(\"delivery\").value] + ($(\"gift\").checked ? 3 : 0);\nconst refresh = () => {\n  $(\"total\").textContent = valid() ? `Total: €${sum()}` : \"Total: check the quantity\";\n  $(\"pay\").disabled = done || !valid();\n  $(\"address\").disabled = $(\"delivery\").value === \"pickup\";\n  if ($(\"address\").disabled) { show(rules[2], false); }\n};\nrules.forEach((rule) => { $(rule.id).addEventListener(\"input\", () => show(rule, false)); });\n$(\"quantity\").addEventListener(\"input\", refresh); $(\"delivery\").addEventListener(\"input\", refresh); $(\"gift\").addEventListener(\"click\", refresh);\n$(\"checkout\").addEventListener(\"submit\", (event) => {\n  event.preventDefault();\n  const wrong = rules.filter((rule) => !rule.ok($(rule.id).value.trim()));\n  rules.forEach((rule) => show(rule, wrong.includes(rule)));\n  if (wrong.length > 0) {\n    $(\"status\").textContent = \"Fix the fields above.\";\n    $(wrong[0].id).focus();\n    return;\n  }\n  done = true;\n  refresh();\n  $(\"status\").textContent = `Order placed for ${$(\"name\").value.trim()}: €${sum()}`;\n});\nrefresh();",
    "const $ = (id) => document.querySelector(\"#\" + id);\nconst PRICE = 24, SHIPPING = { standard: 5, express: 12, pickup: 0 };\nlet done = false;\nconst rules = [\n  { id: \"name\", text: \"Enter your name.\", ok: (v) => v.length > 0 },\n  { id: \"email\", text: \"Enter an email like name@example.com.\", ok: (v) => { const parts = v.split(\"@\"); return parts.length === 2 && parts[0] !== \"\" && !v.includes(\" \") && parts[1].lastIndexOf(\".\") > 0 && !parts[1].endsWith(\".\"); } },\n  { id: \"address\", text: \"Enter your address.\", ok: (v) => $(\"delivery\").value === \"pickup\" || v !== \"\" }\n];\nconst show = (rule, wrong) => {\n  $(rule.id + \"-error\").textContent = wrong ? rule.text : \"\";\n  if (wrong) { $(rule.id).setAttribute(\"aria-invalid\", \"true\"); } else { $(rule.id).removeAttribute(\"aria-invalid\"); }\n};\nconst units = () => Number($(\"quantity\").value);\nconst valid = () => Number.isInteger(units()) && units() >= 1 && units() <= 10;\nconst sum = () => units() * PRICE + SHIPPING[$(\"delivery\").value] + ($(\"gift\").checked ? 3 : 0);\nconst refresh = () => {\n  $(\"total\").textContent = valid() ? `Total: €${sum()}` : \"Total: check the quantity\";\n  $(\"pay\").disabled = done || !valid();\n  $(\"address\").disabled = $(\"delivery\").value === \"pickup\";\n  if ($(\"address\").disabled) { show(rules[2], false); }\n};\nrules.forEach((rule) => { $(rule.id).addEventListener(\"input\", () => show(rule, false)); });\n$(\"checkout\").addEventListener(\"input\", refresh); $(\"checkout\").addEventListener(\"change\", refresh);\n$(\"checkout\").addEventListener(\"submit\", (event) => {\n  event.preventDefault();\n  const wrong = rules.filter((rule) => !rule.ok($(rule.id).value.trim()));\n  rules.forEach((rule) => show(rule, wrong.includes(rule)));\n  if (wrong.length > 0) {\n    $(\"status\").textContent = \"Fix the fields above.\";\n    $(wrong[0].id).focus();\n    return;\n  }\n  done = true;\n  refresh();\n  $(\"status\").textContent = `Order placed for ${$(\"name\").value.trim()}: €${sum()}`;\n});\nrefresh();",
  ],
  "atlas.forms-quality-lists": [
    "const check = (cheapest) => {\n  const lists = [[3], [9, 2, 5], [2, 9, 5], [9, 5, 2], [100, 20, 3], [9, 10], [10, 9], [1000, 999, 1001]];\n  const right = lists.every((list) => {\n    const copy = [...list];\n    const answer = cheapest(copy);\n    return answer === Math.min(...list) && copy.join(\"-\") === list.join(\"-\");\n  });\n  return right && cheapest([]) === null;\n};",
  ],
  "atlas.forms-quality-back": [
    "function pageAfter(next) {\n  if (!next || !next.startsWith(\"/\") || next.startsWith(\"//\")) return \"/\";\n  const good = (c) => (c >= \"a\" && c <= \"z\") || (c >= \"A\" && c <= \"Z\") || (c >= \"0\" && c <= \"9\") || \"/-_?=&.#\".includes(c);\n  return next.split(\"\").every(good) ? next : \"/\";\n}",
    "const signs = \"/-_?=&.#ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789\".split(\"\");\nfunction pageAfter(next) {\n  const text = next || \"\";\n  let ok = text[0] === \"/\" && text[1] !== \"/\";\n  for (let i = 0; i < text.length; i++) {\n    if (!signs.includes(text[i])) ok = false;\n  }\n  return ok ? text : \"/\";\n}",
  ],
  "atlas.forms-quality-reviews": [
    "const signs = { \"&\": \"&amp;\", \"<\": \"&lt;\", \">\": \"&gt;\", '\"': \"&quot;\" };\nconst safe = (text) => text.split(\"\").map((c) => signs[c] || c).join(\"\");\nconst reviewHtml = (r) => `<p title=\"${safe(r.name)}\">${safe(r.text)}</p>`;",
    "function safe(text) {\n  let out = \"\";\n  for (const c of text) {\n    if (c === \"&\") out += \"&amp;\";\n    else if (c === \"<\") out += \"&lt;\";\n    else if (c === \">\") out += \"&gt;\";\n    else if (c === '\"') out += \"&quot;\";\n    else out += c;\n  }\n  return out;\n}\nfunction reviewHtml(review) {\n  return '<p title=\"' + safe(review.name) + '\">' + safe(review.text) + \"</p>\";\n}",
  ],
  "atlas.forms-quality-basket": [
    "const store = openStore();\nconst ok = (n) => (Number.isInteger(n) && n >= 0 ? n : 0);\nlet basket = {};\ntry {\n  const old = JSON.parse(store.getItem(\"basket\")) || {};\n  basket = { lamp: ok(old.lamp), box: ok(old.box) };\n} catch (e) {\n  basket = { lamp: 0, box: 0 };\n}\nconst show = (more) => { document.getElementById(\"status\").textContent = `Lamps: ${basket.lamp}, boxes: ${basket.box}${more}`; };\nconst plus = (key) => () => {\n  basket[key] += 1;\n  let more = \"\";\n  try { store.setItem(\"basket\", JSON.stringify(basket)); } catch (e) { more = \" (not saved)\"; }\n  show(more);\n};\ndocument.getElementById(\"addLamp\").addEventListener(\"click\", plus(\"lamp\"));\ndocument.getElementById(\"addBox\").addEventListener(\"click\", plus(\"box\"));\nshow(\"\");",
  ],
  "atlas.forms-quality-draft": [
    "const store = openStore();\nconst $ = (id) => document.getElementById(id);\nconst old = store.getItem(\"draft\");\nif (old) {\n  try {\n    const draft = JSON.parse(old) || {};\n    const text = draft.text, day = draft.day;\n    if (typeof text === \"string\" && text.trim() && typeof day === \"number\" && today() - day < 8) {\n      $(\"review\").value = text;\n      $(\"status\").textContent = \"Your draft is back\";\n    }\n  } catch {\n    console.log(\"unreadable\");\n  }\n}\n$(\"review\").addEventListener(\"input\", (event) => {\n  const text = event.target.value;\n  if (text.trim()) store.setItem(\"draft\", JSON.stringify({ day: today(), text }));\n  else store.removeItem(\"draft\");\n});\n$(\"form\").addEventListener(\"submit\", (event) => {\n  event.preventDefault();\n  const empty = !$(\"review\").value.trim();\n  $(\"status\").textContent = empty ? \"Write your review first\" : \"Thank you for your review\";\n  if (!empty) {\n    $(\"review\").value = \"\";\n    store.removeItem(\"draft\");\n  }\n});",
  ],
  "atlas.forms-quality-site": [
    "const safe = (t) => t.split(\"&\").join(\"&amp;\").split(\"<\").join(\"&lt;\").split(\">\").join(\"&gt;\").split('\"').join(\"&quot;\");\nfunction linkHtml(customer) {\n  const url = customer.address.trim(), lower = url.toLowerCase();\n  const good = lower.indexOf(\"https://\") === 0 || lower.indexOf(\"http://\") === 0;\n  if (!good) return `<span>${safe(customer.name)}</span>`;\n  return `<a href=\"${safe(url)}\" rel=\"ugc\">${safe(customer.name)}</a>`;\n}",
  ],
  "atlas.forms-quality-online": [
    "function problem(files, page, link) {\n  const outside = [\"https://\", \"http://\", \"#\"].some((start) => link.startsWith(start));\n  if (outside) return \"\";\n  if (link.indexOf(\"file:\") === 0 || link.includes(\"\\\\\")) return \"only on your computer\";\n  let path = link.includes(\"#\") ? link.slice(0, link.indexOf(\"#\")) : link;\n  if (path.endsWith(\"/\")) path += \"index.html\";\n  if (!path.startsWith(\"/\")) path = page.slice(0, page.lastIndexOf(\"/\") + 1) + path;\n  const out = [];\n  path.split(\"/\").forEach((part) => {\n    if (part === \"..\") out.pop();\n    else if (part) out.push(part);\n  });\n  const name = out.join(\"/\");\n  if (files.indexOf(name) >= 0) return \"\";\n  return files.some((f) => f.toLowerCase() === name.toLowerCase()) ? \"capital letters\" : \"not there\";\n}",
  ],
  "atlas.forms-server-remember": [
    "const country = document.querySelector(\"#country\");\nconst message = document.querySelector(\"#status\");\nconst known = {};\nconst write = () => {\n  const c = country.value;\n  message.textContent = !c ? \"Choose a country.\" : typeof known[c] === \"number\" ? `${c}: €${known[c]}` : \"Checking…\";\n};\ncountry.addEventListener(\"change\", (event) => {\n  const c = event.target.value;\n  if (c && !Object.keys(known).includes(c)) {\n    known[c] = null;\n    askServer(`/delivery/${c}`, (status, data) => { known[c] = data.price; write(); });\n  }\n  write();\n});",
    "const country = document.querySelector(\"#country\");\nconst message = document.querySelector(\"#status\");\nconst answers = [];\nfunction draw() {\n  if (country.value === \"\") { message.textContent = \"Choose a country.\"; return; }\n  const one = answers.find(function (a) { return a.name === country.value; });\n  message.textContent = one.price === null ? \"Checking…\" : one.name + \": €\" + one.price;\n}\ncountry.addEventListener(\"change\", function () {\n  const name = country.value;\n  if (name !== \"\" && !answers.some(function (a) { return a.name === name; })) {\n    const one = { name: name, price: null };\n    answers.push(one);\n    askServer(\"/delivery/\" + name, function (status, data) {\n      one.price = data.price;\n      draw();\n    });\n  }\n  draw();\n});",
  ],
  "atlas.forms-measure-form": [
    "const $ = (id) => document.getElementById(id);\nfor (const id of [\"person\", \"email\"]) $(id).addEventListener(\"input\", begin);\nlet begun = 0;\nfunction begin() {\n  begun += 1;\n  if (begun === 1) record(\"form_started\", {});\n}\nconst refuse = (field, text) => {\n  $(\"status\").textContent = text;\n  record(\"form_refused\", { field });\n};\n$(\"join\").addEventListener(\"click\", () => {\n  if (!$(\"person\").value.trim()) return refuse(\"person\", \"Enter your first name.\");\n  if ($(\"email\").value.indexOf(\"@\") < 0) return refuse(\"email\", \"This email has no @.\");\n  $(\"status\").textContent = \"Welcome!\";\n  $(\"join\").disabled = true;\n  record(\"form_sent\", {});\n});",
  ],
  "atlas.forms-measure-purposes": [
    "const $ = (id) => document.getElementById(id);\nconst uses = [\"statistics\", \"adverts\"];\nlet accepted = [];\n$(\"status\").textContent = \"Choose what we may do.\";\nconst save = () => {\n  accepted = uses.filter((id) => $(id).checked);\n  $(\"status\").textContent = accepted.length ? \"Saved: \" + accepted.join(\" and \") : \"Everything is refused.\";\n};\n$(\"save\").addEventListener(\"click\", save);\n$(\"none\").addEventListener(\"click\", () => { uses.forEach((id) => { $(id).checked = false; }); save(); });\n$(\"look\").addEventListener(\"click\", () => accepted.forEach((purpose) => record(\"looked\", { purpose })));",
  ],
  "atlas.forms-measure-sources": [
    "function sourceReport(visits) {\n  const by = {};\n  visits.forEach((visit) => {\n    const address = visit.address, paid = visit.paid;\n    const query = address.split(\"#\")[0].split(\"?\")[1] || \"\";\n    const found = query.split(\"&\").map((p) => p.split(\"=\")).find((p) => p[0] === \"utm_source\");\n    let source = ((found && found[1]) || \"unknown\").toLowerCase();\n    source = source.split(\"_\").join(\"-\").split(\"+\").join(\"-\").split(\"%20\").join(\"-\");\n    by[source] = by[source] || { source, visits: 0, orders: 0, sales: 0 };\n    by[source].visits++;\n    by[source].orders += paid > 0 ? 1 : 0;\n    by[source].sales += paid;\n  });\n  return Object.values(by).sort((a, b) => (a.sales === b.sales ? a.visits - b.visits : b.sales - a.sales));\n}",
    "function sourceReport(visits) {\n  const names = [];\n  const clean = (address) => {\n    const query = address.split(\"#\")[0].split(\"?\")[1] || \"\";\n    let name = \"\";\n    for (const pair of query.split(\"&\")) {\n      const two = pair.split(\"=\");\n      if (two[0] === \"utm_source\") name = two[1];\n    }\n    return name.toLowerCase().replaceAll(\"_\", \"-\").replaceAll(\"+\", \"-\").replaceAll(\"%20\", \"-\") || \"unknown\";\n  };\n  const all = visits.map((v) => ({ source: clean(v.address), paid: v.paid }));\n  for (const v of all) if (!names.includes(v.source)) names.push(v.source);\n  const rows = names.map((source) => {\n    const mine = all.filter((v) => v.source === source);\n    return { source: source, visits: mine.length, orders: mine.filter((v) => v.paid > 0).length, sales: mine.reduce((n, v) => n + v.paid, 0) };\n  });\n  rows.sort((a, b) => a.visits - b.visits);\n  rows.sort((a, b) => b.sales - a.sales);\n  return rows;\n}",
  ],
  "atlas.forms-access-menu": [
    "const $ = (id) => document.getElementById(id);\nconst ids = [\"cheap\", \"dear\", \"name\", \"recent\"];\nconst isOpen = () => $(\"sort\").getAttribute(\"aria-expanded\") === \"true\";\nconst toggle = (open) => {\n  $(\"choices\").hidden = !open;\n  $(\"sort\").setAttribute(\"aria-expanded\", String(open));\n  $(open ? ids[0] : \"sort\").focus();\n};\n$(\"sort\").addEventListener(\"click\", () => toggle(!isOpen()));\n$(\"sort\").addEventListener(\"keydown\", (e) => { if (e.key === \"ArrowDown\") { e.preventDefault(); toggle(true); } });\nids.forEach((id, i) => {\n  $(id).addEventListener(\"keydown\", (e) => {\n    const to = { ArrowDown: i === 3 ? 0 : i + 1, ArrowUp: i === 0 ? 3 : i - 1, Home: 0, End: 3 }[e.key];\n    if (to !== undefined) { e.preventDefault(); $(ids[to]).focus(); }\n    if (e.key === \"Escape\") toggle(false);\n  });\n  $(id).addEventListener(\"click\", () => { $(\"sort\").textContent = `Sort: ${$(id).textContent}`; toggle(false); });\n});",
    "const sort = document.querySelector(\"#sort\");\nconst choices = document.querySelector(\"#choices\");\nconst lines = [\"#cheap\", \"#dear\", \"#name\", \"#recent\"].map((s) => document.querySelector(s));\nconst open = () => { choices.hidden = false; sort.setAttribute(\"aria-expanded\", true); lines[0].focus(); };\nconst close = () => { choices.hidden = true; sort.setAttribute(\"aria-expanded\", false); sort.focus(); };\nsort.addEventListener(\"click\", () => (choices.hidden ? open() : close()));\nsort.addEventListener(\"keydown\", (event) => { if (event.key === \"ArrowDown\") open(); });\nchoices.addEventListener(\"keydown\", (event) => {\n  const at = lines.indexOf(document.activeElement);\n  if (event.key === \"ArrowDown\") lines[at + 1 < 4 ? at + 1 : 0].focus();\n  if (event.key === \"ArrowUp\") lines[at > 0 ? at - 1 : 3].focus();\n  if (event.key === \"Home\") lines[0].focus();\n  if (event.key === \"End\") lines[3].focus();\n  if (event.key === \"Escape\") close();\n});\nchoices.addEventListener(\"click\", (event) => {\n  if (event.target.tagName !== \"BUTTON\") return;\n  sort.textContent = \"Sort: \" + event.target.textContent;\n  close();\n});",
  ],
  "atlas.forms-steps-place": [
    "const firstInLine = (names) => names[0] || \"Nobody\";\nconst lastInLine = (names) => names.at(-1) || \"Nobody\";",
    "function firstInLine(names) {\n  return names.length ? names[0] : \"Nobody\";\n}\nfunction lastInLine(names) {\n  let last = \"Nobody\";\n  for (const name of names) { last = name; }\n  return last;\n}",
  ],
  "atlas.forms-steps-object": [
    "const productLabel = (p) => `${p.name}: €${p.price}`;\nconst sellOne = (product) => { product.stock = Math.max(0, product.stock - 1); };",
    "function productLabel(p) { return p[\"name\"] + \": €\" + p[\"price\"]; }\nfunction sellOne(p) { if (p.stock === 0) { return; } p.stock--; }",
  ],
  "atlas.forms-steps-loop": [
    "const countLow = (products) => products.filter((p) => p.stock < 3).length;\nconst highestPrice = (products) => Math.max(0, ...products.map((p) => p.price));",
    "function countLow(products) {\n  let n = 0;\n  for (let i = 0; i < products.length; i++) { if (products[i].stock <= 2) n++; }\n  return n;\n}\nfunction highestPrice(products) {\n  if (products.length === 0) return 0;\n  return products.map((p) => p.price).sort((a, b) => b - a)[0];\n}",
    "function countLow(products) { return products.reduce((n, p) => (p.stock <= 2 ? n + 1 : n), 0); }\nfunction highestPrice(products) { let h = 0; products.forEach((p) => { h = p.price > h ? p.price : h; }); return h; }",
  ],
  "atlas.forms-steps-find": [
    "const findProduct = (products, name) => products.find((p) => p.name === name) || null;",
    "function findProduct(products, name) {\n  let found = null;\n  let i = 0;\n  while (found === null && i < products.length) {\n    if (products[i].name === name) found = products[i];\n    i += 1;\n  }\n  return found;\n}",
    "function findProduct(products, name) {\n  const at = products.findIndex((p) => p.name === name);\n  return at === -1 ? null : products[at];\n}",
  ],
  "atlas.forms-steps-build": [
    "const presentsFor = (products, budget) => products.filter((p) => p.price <= budget && p.stock);",
    "function presentsFor(products, budget) {\n  let presents = [];\n  products.forEach(function (p) {\n    if (p.stock === 0) return;\n    if (p.price > budget) return;\n    presents = [...presents, p];\n  });\n  return presents;\n}",
  ],
  "atlas.forms-steps-functions": [
    "const available = (products) => products.filter((p) => p.stock);\nconst newsletterLines = (products) => products.map((p) => `${p.name}, €${p.price}`);",
    "function available(products) {\n  const out = [];\n  for (const p of products) { if (p.stock >= 1) { out[out.length] = p; } }\n  return out;\n}\nfunction newsletterLines(products) {\n  const out = [];\n  for (const p of products) { out.push([p.name, \"€\" + p.price].join(\", \")); }\n  return out;\n}",
  ],
  "atlas.forms-steps-days": [
    "const change = (visits) => {\n  const two = visits.slice(-2);\n  return two.length < 2 ? \"Not enough days\" : two[1] - two[0];\n};\nconst visitsOn = (visits, day) => (visits[day - 1] === undefined ? \"Unknown day\" : visits[day - 1]);",
    "function change(visits) {\n  if (visits.length <= 1) { return \"Not enough days\"; }\n  return visits.at(-1) - visits.at(-2);\n}\nfunction visitsOn(visits, day) {\n  const found = visits.find((n, i) => i + 1 === day);\n  return found === undefined ? \"Unknown day\" : found;\n}",
  ],
  "atlas.forms-steps-parcels": [
    "const slowLabels = (parcels, limit) => parcels.filter((p) => p.days > limit).map((p) => `${p.customer}, ${p.city} (${p.days} days)`);\nconst countIf = (list, test) => list.filter(test).length;",
    "function slowLabels(parcels, limit) {\n  const out = [];\n  for (const p of parcels) if (p.days > limit) out.push(p.customer + \", \" + p.city + \" (\" + p.days + \" days)\");\n  return out;\n}\nconst countIf = (list, test) => list.reduce((n, item) => n + (test(item) ? 1 : 0), 0);",
  ],
  "atlas.forms-steps-evening": [
    "const orderTotal = (order) => order.lines.reduce((sum, line) => sum + line.price * line.quantity, 0);\nconst earned = (orders) => orders.filter((o) => o.paid).map(orderTotal).reduce((a, b) => a + b, 0);\nconst notPaid = (orders) => orders.filter((o) => !o.paid).map((o) => o.customer);\nconst biggestOrder = (orders) => orders.toSorted((a, b) => orderTotal(b) - orderTotal(a))[0] || null;",
    "function orderTotal(order) {\n  let t = 0;\n  for (let i = 0; i < order.lines.length; i++) t += order.lines[i].quantity * order.lines[i].price;\n  return t;\n}\nfunction earned(orders) { let s = 0; orders.forEach((o) => { s += o.paid ? orderTotal(o) : 0; }); return s; }\nfunction notPaid(orders) { return orders.flatMap((o) => (o.paid ? [] : [o.customer])); }\nfunction biggestOrder(orders) {\n  if (!orders.length) return null;\n  const most = Math.max(...orders.map(orderTotal));\n  return orders.find((o) => orderTotal(o) === most);\n}",
  ],
  "atlas.forms-first-values": [
    "let shopName = 'Harbor & Pine';\nlet lamps = 12",
    "const shopName = `Harbor & Pine`, lamps = 10 + 2;",
  ],
  "atlas.forms-first-total": [
    "const price = 24;\nconst quantity = 3;\nconst delivery = 5;\nlet total = quantity * price\nlet withDelivery = price * quantity + delivery",
  ],
  "atlas.forms-first-change": [
    "let stock = 20;\nlet sold = 0;\nstock -= 5;\nsold += 5;\nstock -= 3;\nsold += 3;",
    "let stock = 20;\nlet sold = 0;\nfor (const n of [5, 3]) {\n  sold = n + sold;\n  stock = 20 - sold;\n}",
  ],
  "atlas.forms-first-sentence": [
    "const product = \"Oak lamp\";\nconst price = 24;\nconst label = `${product}: €${price}`;\nconst offer = `Two for €${2 * price}`;",
    "const product = \"Oak lamp\";\nconst price = 24;\nconst two = price + price;\nconst label = product + \": \" + \"€\" + price;\nconst offer = \"Two for €\" + two;",
  ],
  "atlas.forms-first-repair": [
    "const product = 'Oak lamp';\nconst price = 24;\nconst label = product + ': €' + price;",
  ],
  "atlas.forms-first-function": [
    "const withDelivery = (total) => total + 5;",
    "function withDelivery(total) {\n  const delivery = 5;\n  const all = total + delivery;\n  return all;\n}",
  ],
  "atlas.forms-first-choice": [
    "function delivery(total) {\n  if (total < 50) return 5;\n  return 0;\n}",
    "const delivery = (total) => (total < 50 ? 5 : 0);",
  ],
  "atlas.forms-first-receipt": [
    "const receiptLine = (name, price, quantity) => `${quantity} x ${name}: €${quantity * price}`;\nconst delivery = (total) => (total >= 50 ? 0 : 5);\nconst toPay = (price, quantity) => price * quantity + delivery(price * quantity);",
    "function receiptLine(name, price, quantity) {\n  const total = quantity * price;\n  return quantity + \" x \" + name + \": €\" + total;\n}\nfunction delivery(total) {\n  let cost = 5;\n  if (total > 49.99) { cost = 0; }\n  return cost;\n}\nfunction toPay(price, quantity) {\n  let sum = price * quantity;\n  sum += delivery(sum);\n  return sum;\n}",
  ],
  "atlas.forms-case-carrier": [
    "const $ = (id) => document.getElementById(id);\nconst data = readCarriers();\nconst cost = (c, n) => c.month + c.parcel * n;\nconst best = (n) => {\n  const now = data.carriers.find((c) => c.name === data.today);\n  const low = Math.min(...data.carriers.map((c) => cost(c, n)));\n  return cost(now, n) === low ? now : data.carriers.find((c) => cost(c, n) === low);\n};\nconst update = () => {\n  const text = $(\"parcels\").value.trim(), n = Number(text);\n  if (!text || !Number.isInteger(n) || n < 0) {\n    $(\"advice\").textContent = \"Enter a whole number of parcels.\";\n    $(\"doubt\").textContent = \"\";\n    return;\n  }\n  $(\"costs\").replaceChildren(...data.carriers.map((c) => {\n    const li = document.createElement(\"li\");\n    li.textContent = `${c.name}: €${cost(c, n)} a month`;\n    return li;\n  }));\n  const pick = best(n);\n  const now = data.carriers.find((c) => c.name === data.today);\n  $(\"advice\").textContent = pick.name === data.today ? `Keep ${data.today}.` : `Choose ${pick.name}: €${cost(now, n) - cost(pick, n)} less than today each month.`;\n  $(\"doubt\").textContent = `Half as many parcels: ${best(n / 2).name}. Twice as many: ${best(2 * n).name}.`;\n};\n$(\"parcels\").addEventListener(\"input\", update);\nupdate();",
    "const data = readCarriers();\nconst list = document.querySelector(\"#costs\");\nconst field = document.querySelector(\"#parcels\");\nlet today = null;\nfor (const c of data.carriers) { if (c.name === data.today) { today = c; } }\nfunction sorted(n) {\n  return data.carriers.map(function (c) { return { name: c.name, total: c.month + c.parcel * n, stay: c === today ? 0 : 1 }; })\n    .sort(function (a, b) { return a.total - b.total || a.stay - b.stay; });\n}\nfunction draw() {\n  const n = parseFloat(field.value);\n  const advice = document.querySelector(\"#advice\"), doubt = document.querySelector(\"#doubt\");\n  if (isNaN(n) || n < 0 || Math.floor(n) !== n) {\n    advice.textContent = \"Enter a whole number of parcels.\";\n    doubt.textContent = \"\";\n    return;\n  }\n  list.replaceChildren();\n  data.carriers.forEach(function (c) {\n    const li = document.createElement(\"li\");\n    li.textContent = c.name + \": €\" + (c.month + c.parcel * n) + \" a month\";\n    list.appendChild(li);\n  });\n  const first = sorted(n)[0];\n  if (first.stay === 0) { advice.textContent = \"Keep \" + first.name + \".\"; }\n  else { advice.textContent = \"Choose \" + first.name + \": €\" + (today.month + today.parcel * n - first.total) + \" less than today each month.\"; }\n  doubt.textContent = \"Half as many parcels: \" + sorted(n / 2)[0].name + \". Twice as many: \" + sorted(n * 2)[0].name + \".\";\n}\nfield.addEventListener(\"input\", draw);\ndraw();",
  ],
};

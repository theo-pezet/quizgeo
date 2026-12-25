// Other right answers for Modules 4 to 6, in the JavaScript that people meet
// outside the lessons. forms-modern.test.mjs checks that the tests accept them.
const q=(...ids)=>ids.map(i=>`const ${i.replace(/-(\w)/g,(m,a)=>a.toUpperCase())} = document.querySelector("#${i}");`).join("\n")+"\n";
const data=`const products = JSON.parse(document.querySelector("#shop-data").textContent);\n`;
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
};

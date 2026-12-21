// ATLAS JavaScript workspace — single experimental mini-cart demonstration.
// No curriculum item or versioned activity is added: this is a local
// integration demo showing the QuickJS-WASM Runner manipulating an ATLAS
// sanitized virtual DOM document, a controlled click, the existing sandboxed
// preview and synchronous diagnostics. It carries no skill credit.

export const ATLAS_JS_DEMO_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Harbor &amp; Pine — Mini cart (fictional demo)</title>
  </head>
  <body>
    <main id="shop" class="shop">
      <header class="shop-header">
        <h1>Harbor &amp; Pine</h1>
        <p class="shop-subtitle">Mini cart — fictional workshop storefront demo</p>
      </header>
      <section class="product" aria-label="Featured product">
        <h2 id="product-name">Ash lounge chair</h2>
        <p id="unit-price" class="price">Unit price: 40 €</p>
        <p id="quantity" class="quantity">Quantity: <span id="qty">0</span></p>
        <button id="add-item" class="btn" type="button">Add one item</button>
      </section>
      <section id="cart" class="cart" aria-label="Cart summary">
        <h2>Cart summary</h2>
        <p id="cart-status" class="status">Cart is empty.</p>
        <p id="cart-total" class="total">Total: 0 €</p>
        <p id="cart-note" class="note muted">Add an item to start.</p>
      </section>
    </main>
  </body>
</html>`;

export const ATLAS_JS_DEMO_CSS = `.shop { width: 100%; max-width: 48rem; margin: 0 auto; padding: 1rem; font-family: system-ui, sans-serif; color: #20282b; background-color: #f7f8fa; line-height: 1.5; }
.shop-header h1 { color: #246b59; font-size: 1.5rem; }
.shop-subtitle { color: #626d72; }
.product, .cart { background-color: #ffffff; border: 1px solid #d6dde0; border-radius: 8px; padding: 1rem; margin-top: 1rem; }
.btn { background-color: #246b59; color: #ffffff; border: 0; border-radius: 6px; padding: 0.5rem 0.75rem; font-weight: 700; }
.total { font-weight: 700; }
.status.highlight { color: #175243; font-weight: 700; }
.cart.discount, .note.discount { background-color: #fff3cd; padding: 0.25rem 0.5rem; border-radius: 4px; }
.muted { color: #626d72; }`;

export const ATLAS_JS_DEMO_SCRIPT = `const addButton = document.querySelector('#add-item');
const quantityDisplay = document.querySelector('#qty');
const status = document.querySelector('#cart-status');
const total = document.querySelector('#cart-total');
const note = document.querySelector('#cart-note');
const cart = document.querySelector('#cart');
const UNIT_PRICE = 40;
let quantity = 0;

addButton.addEventListener('click', function () {
  quantity = quantity + 1;
  quantityDisplay.textContent = String(quantity);
  status.textContent = quantity === 1 ? '1 item in cart.' : quantity + ' items in cart.';
  const amount = quantity * UNIT_PRICE;
  total.textContent = 'Total: ' + amount + ' €';
  note.textContent = amount >= 80 ? 'Quantity discount available.' : 'Add one more item for a discount.';
  status.classList.add('highlight');
  note.classList.remove('muted');
  cart.classList.toggle('discount', amount >= 80);
  note.classList.toggle('discount', amount >= 80);
  console.log('added', quantity, amount);
});

console.log('cart ready', UNIT_PRICE);`;

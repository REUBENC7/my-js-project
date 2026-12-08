import { products } from "./product.js";

const state = {
  search: "",
  sort: "default",
  cart: []
};

// ---------- Derived data ----------

function getVisibleProducts() {
  const text = state.search.trim().toLowerCase();

  let visible = products.filter((product) =>
    product.name.toLowerCase().includes(text)
  );

  if (state.sort === "price-low") {
    visible.sort((a, b) => a.price - b.price);
  } else if (state.sort === "price-high") {
    visible.sort((a, b) => b.price - a.price);
  } else if (state.sort === "rating") {
    visible.sort((a, b) => b.rating.stars - a.rating.stars);
  }

  return visible;
}

function getStockStatus(product) {
  if (product.stock === 0) {
    return { label: "Out of Stock", className: "stock-out" };
  }
  if (product.stock > 0 && product.stock <= 3) {
    return { label: `Only ${product.stock} left`, className: "stock-low" };
  }
  return { label: "In Stock", className: "stock-in" };
}

function cartCount() {
  return state.cart.reduce((total, item) => total + item.quantity, 0);
}

function cartTotal() {
  return state.cart.reduce((total, item) => {
    const product = products.find((p) => p.id === item.id);
    return product ? total + product.price * item.quantity : total;
  }, 0);
}

// ---------- Cart actions ----------

function addToCart(productId, quantityToAdd = 1) {
  if (!Number.isInteger(quantityToAdd) || quantityToAdd < 1) {
    return { ok: false, message: "Please choose a quantity of at least 1." };
  }

  const product = products.find((p) => p.id === productId);
  if (!product) {
    return { ok: false, message: "This product could not be found." };
  }

  if (product.stock < 1) {
    return { ok: false, message: `${product.name} is out of stock.` };
  }

  const existingItem = state.cart.find((item) => item.id === productId);
  const currentQuantity = existingItem ? existingItem.quantity : 0;
  const newQuantity = currentQuantity + quantityToAdd;

  if (newQuantity > product.stock) {
    const remaining = product.stock - currentQuantity;
    if (remaining > 0) {
      return { ok: false, message: `Only ${remaining} more ${product.name} can be added.` };
    }
    return { ok: false, message: `You already have the maximum available (${product.stock}).` };
  }

  if (existingItem) {
    existingItem.quantity = newQuantity;
  } else {
    state.cart.push({ id: productId, quantity: newQuantity });
  }

  return { ok: true, message: "Added to cart ✓", quantity: newQuantity };
}

function changeQuantity(productId, delta) {
  const item = state.cart.find((i) => i.id === productId);
  if (!item) return { ok: false, message: "This item is not in your cart." };

  const newQuantity = item.quantity + delta;

  if (newQuantity < 1) {
    removeFromCart(productId);
    return { ok: true, message: "Item removed." };
  }

  const product = products.find((p) => p.id === productId);
  if (product && newQuantity > product.stock) {
    return { ok: false, message: `Only ${product.stock} ${product.name} in stock.` };
  }

  item.quantity = newQuantity;
  return { ok: true, message: "Quantity updated." };
}

function removeFromCart(productId) {
  state.cart = state.cart.filter((item) => item.id !== productId);
}

// ---------- Rendering ----------

function renderProducts() {
  const visible = getVisibleProducts();

  if (visible.length === 0) {
    document.querySelector(".js-product-grid").innerHTML =
      `<p>No products match your search.</p>`;
    return;
  }

  let homeHTML = "";

  visible.forEach((product) => {
    const status = getStockStatus(product);
    const disabled = product.stock === 0 ? "disabled" : "";

    homeHTML += `
      <div class="product-container">
        <div class="product-image-container">
          <img class="product-image" src="${product.image}">
        </div>

        <div class="stock-badge ${status.className}">${status.label}</div>

        <div class="product-name">${product.name}</div>

        <div class="product-rating-container">
          <div class="product-rating-stars">${product.rating.stars} stars</div>
          <div class="product-rating-count">${product.rating.count}</div>
        </div>

        <div class="product-price">KSh ${product.price}</div>

        <button class="add-to-cart-button js-add-to-cart"
          data-product-id="${product.id}" ${disabled}>
          Add to Cart
        </button>
      </div>`;
  });

  document.querySelector(".js-product-grid").innerHTML = homeHTML;
}

function renderCart() {
  const itemsContainer = document.querySelector("#cart-items");
  const totalContainer = document.querySelector("#cart-total");

  if (state.cart.length === 0) {
    itemsContainer.innerHTML = `<p>Your cart is empty.</p>`;
  } else {
    itemsContainer.innerHTML = state.cart
      .map((item) => {
        const product = products.find((p) => p.id === item.id);
        if (!product) return "";
        return `
          <div class="cart-row">
            <span>${product.name} × ${item.quantity}</span>
            <span>KSh ${product.price * item.quantity}</span>
            <button class="js-decrease" data-product-id="${item.id}">−</button>
            <button class="js-increase" data-product-id="${item.id}">+</button>
            <button class="js-remove" data-product-id="${item.id}">Remove</button>
          </div>`;
      })
      .join("");
  }

  totalContainer.textContent = `Total: KSh ${cartTotal()}`;
  updateCartBadge();
}

function updateCartBadge() {
  document.querySelector("#cart-count").textContent = cartCount();
}

// ---------- Messages ----------

function showMessage(text) {
  document.querySelector("#cart-message").textContent = text;
}

// ---------- Events ----------

document.querySelector("#search").addEventListener("input", (event) => {
  state.search = event.target.value;
  renderProducts();
});

document.querySelector("#sort").addEventListener("change", (event) => {
  state.sort = event.target.value;
  renderProducts();
});

document.querySelector(".js-product-grid").addEventListener("click", (event) => {
  const button = event.target.closest(".js-add-to-cart");
  if (!button) return;

  const result = addToCart(button.dataset.productId);
  showMessage(result.message);
  renderCart();
});

document.querySelector("#cart-items").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  const productId = button.dataset.productId;

  if (button.classList.contains("js-increase")) {
    showMessage(changeQuantity(productId, 1).message);
  } else if (button.classList.contains("js-decrease")) {
    showMessage(changeQuantity(productId, -1).message);
  } else if (button.classList.contains("js-remove")) {
    removeFromCart(productId);
    showMessage("Item removed.");
  }

  renderCart();
});

// ---------- Start ----------

renderProducts();
renderCart();
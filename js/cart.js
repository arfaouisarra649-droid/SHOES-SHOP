

const CART_KEY = "shoesShopCart";
const DELIVERY_FEE = 8;

// =====================================
// CART DATA
// =====================================

function getCart() {
    try {
        return JSON.parse(localStorage.getItem(CART_KEY)) || [];
    } catch (error) {
        return [];
    }
}

function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

function formatPrice(price) {
    return Number(price).toFixed(3) + " DT";
}

// =====================================
// DISPLAY CART
// =====================================

function displayCart() {

    const cart = getCart();

    const container = document.getElementById("cart-items");
    const subtotalElement = document.getElementById("cart-subtotal");
    const deliveryElement = document.getElementById("cart-delivery-fee");
    const totalElement = document.getElementById("cart-total");
    const countElement = document.getElementById("cart-count");
    const itemsCountElement = document.getElementById("cart-items-count");
    const checkoutButton = document.getElementById("checkout-btn");

    if (!container) return;

    const totalQuantity = cart.reduce(
        (sum, item) => sum + Number(item.quantity || 0),
        0
    );

    const subtotal = cart.reduce(
        (sum, item) =>
            sum + Number(item.price) * Number(item.quantity),
        0
    );

    // Delivery is charged only when cart is not empty
    const deliveryFee = cart.length > 0 ? DELIVERY_FEE : 0;

    const total = subtotal + deliveryFee;

    if (countElement) {
        countElement.textContent = totalQuantity;
    }

    if (itemsCountElement) {
        itemsCountElement.textContent =
            totalQuantity + (totalQuantity > 1 ? " articles" : " article");
    }

    if (subtotalElement) {
        subtotalElement.textContent = formatPrice(subtotal);
    }

    if (deliveryElement) {
        deliveryElement.textContent = formatPrice(deliveryFee);
    }

    if (totalElement) {
        totalElement.textContent = formatPrice(total);
    }

    // Empty cart
    if (cart.length === 0) {

        container.innerHTML = `
            <div class="empty-cart">
                <div class="empty-cart-icon">🛒</div>
                <h3>Votre panier est vide</h3>
                <p>Découvrez notre collection et trouvez vos articles préférés.</p>
                <a href="index.html" class="btn">
                    Découvrir la collection
                </a>
            </div>
        `;

        if (checkoutButton) {
            checkoutButton.classList.add("disabled");
            checkoutButton.setAttribute("aria-disabled", "true");
            checkoutButton.href = "#";
        }

        return;
    }

    // Non-empty cart
    if (checkoutButton) {
        checkoutButton.classList.remove("disabled");
        checkoutButton.removeAttribute("aria-disabled");
        checkoutButton.href = "checkout.html";
    }

    container.innerHTML = cart.map(item => `
        <article class="cart-item">

            <img
                src="${escapeHTML(item.image || "")}"
                alt="${escapeHTML(item.name || "")}"
                class="cart-item-image"
            >

            <div class="cart-item-info">

                <h3>${escapeHTML(item.name || "")}</h3>

                <p class="cart-item-price">
                    ${formatPrice(item.price)}
                </p>

                <div class="quantity-control">

                    <button
                        class="quantity-btn"
                        data-action="decrease"
                        data-id="${escapeHTML(item.id)}"
                        aria-label="Diminuer la quantité"
                    >−</button>

                    <span>${Number(item.quantity)}</span>

                    <button
                        class="quantity-btn"
                        data-action="increase"
                        data-id="${escapeHTML(item.id)}"
                        aria-label="Augmenter la quantité"
                    >+</button>

                </div>

            </div>

            <div class="cart-item-right">

                <strong>
                    ${formatPrice(Number(item.price) * Number(item.quantity))}
                </strong>

                <button
                    class="remove-item"
                    data-action="remove"
                    data-id="${escapeHTML(item.id)}"
                >
                    Supprimer
                </button>

            </div>

        </article>
    `).join("");
}

// =====================================
// HTML SECURITY
// =====================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// =====================================
// CART BUTTON EVENTS
// =====================================

document.addEventListener("click", function(event) {

    const button = event.target.closest("[data-action]");

    if (!button) return;

    const action = button.dataset.action;
    const productId = button.dataset.id;

    let cart = getCart();

    const product = cart.find(
        item => String(item.id) === String(productId)
    );

    if (!product) return;

    if (action === "increase") {
        product.quantity = Number(product.quantity) + 1;
    }

    if (action === "decrease") {

        product.quantity = Number(product.quantity) - 1;

        if (product.quantity <= 0) {
            cart = cart.filter(
                item => String(item.id) !== String(productId)
            );
        }
    }

    if (action === "remove") {
        cart = cart.filter(
            item => String(item.id) !== String(productId)
        );
    }

    saveCart(cart);

    displayCart();
});

// =====================================
// INITIALIZATION
// =====================================

document.addEventListener("DOMContentLoaded", function() {

    displayCart();

    console.log("Shopping cart initialized successfully!");

});

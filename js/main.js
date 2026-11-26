
// =====================================
// SHOES SHOP - SUPABASE PRODUCTS
// =====================================

const CART_KEY = "shoesShopCart";

// IDs des catégories dans Supabase
const CATEGORY_IDS = {
    shoes: "3e644b3d-c0ee-4296-894d-d3caeba72afd",
    watches: "b7a92a5d-775c-4027-81d9-d4d172c0f4f2"
};

// Images de remplacement si image_url est vide
const DEFAULT_IMAGE =
    "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=85";

let products = [];

// =====================================
// DISPLAY PRODUCTS
// =====================================

function displayProducts(list, containerId) {
    const container = document.getElementById(containerId);

    if (!container) return;

    if (list.length === 0) {
        container.innerHTML = "<p>Aucun produit disponible pour le moment.</p>";
        return;
    }

    container.innerHTML = list.map(product => `
        <article class="product-card">
            <div class="product-image">
                <img
                    src="${escapeHTML(product.image)}"
                    alt="${escapeHTML(product.name)}"
                    loading="lazy"
                    onerror="this.src='${DEFAULT_IMAGE}'"
                >
            </div>

            <div class="product-info">
                <p class="product-category">
                    ${escapeHTML(product.category)}
                </p>

                <h3>${escapeHTML(product.name)}</h3>

                <p class="product-price">
                    ${Number(product.price).toFixed(3)} DT
                </p>

                <button
                    class="add-to-cart"
                    data-product-id="${product.id}"
                >
                    Ajouter au panier
                </button>
            </div>
        </article>
    `).join("");
}

// Protection du texte affiché dans HTML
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
// LOAD PRODUCTS FROM SUPABASE
// =====================================

async function loadProducts() {
    const containers = [
        "men-products",
        "women-products",
        "watches-products"
    ];

    containers.forEach(id => {
        const container = document.getElementById(id);
        if (container) {
            container.innerHTML = "<p>Chargement des produits...</p>";
        }
    });

    try {
        const { data, error } = await supabaseClient
            .from("products")
            .select("id, name, price, image_url, gender, category_id")
            .eq("is_active", true);

        if (error) {
            throw error;
        }

        products = data.map(product => ({
            id: product.id,
            name: product.name,
            price: Number(product.price),
            gender: product.gender,
            categoryId: product.category_id,
            category:
                product.category_id === CATEGORY_IDS.watches
                    ? "Montres"
                    : product.gender === "Homme"
                        ? "Chaussures Homme"
                        : "Chaussures Femme",
            image: product.image_url || DEFAULT_IMAGE
        }));

        const menProducts = products.filter(product =>
            product.categoryId === CATEGORY_IDS.shoes &&
            product.gender === "Homme"
        );

        const womenProducts = products.filter(product =>
            product.categoryId === CATEGORY_IDS.shoes &&
            product.gender === "Femme"
        );

        const watches = products.filter(product =>
            product.categoryId === CATEGORY_IDS.watches
        );

        displayProducts(menProducts, "men-products");
        displayProducts(womenProducts, "women-products");
        displayProducts(watches, "watches-products");

        console.log("Produits chargés depuis Supabase :", products.length);
        console.log("Chaussures Homme :", menProducts.length);
        console.log("Chaussures Femme :", womenProducts.length);
        console.log("Montres :", watches.length);

    } catch (error) {
        console.error("Erreur de chargement des produits :", error);

        containers.forEach(id => {
            const container = document.getElementById(id);
            if (container) {
                container.innerHTML =
                    "<p>Impossible de charger les produits. Veuillez réessayer.</p>";
            }
        });
    }
}

// =====================================
// CART - LOCAL STORAGE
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

function updateCartCount() {
    const cart = getCart();

    const totalItems = cart.reduce((total, item) => {
        return total + Number(item.quantity || 0);
    }, 0);

    const countElement = document.getElementById("cart-count");

    if (countElement) {
        countElement.textContent = totalItems;
    }
}

// =====================================
// ADD PRODUCT TO CART
// =====================================

function addToCart(productId) {
    const product = products.find(
        item => item.id === productId
    );

    if (!product) {
        alert("Produit introuvable.");
        return;
    }

    const cart = getCart();

    const existingItem = cart.find(
        item => String(item.id) === String(productId)
    );

    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: product.price,
            image: product.image,
            quantity: 1
        });
    }

    saveCart(cart);
    updateCartCount();

    alert(product.name + " ajouté au panier !");
}

// =====================================
// BUTTON EVENTS
// =====================================

document.addEventListener("click", function(event) {
    const button = event.target.closest(".add-to-cart");

    if (button) {
        const productId = button.dataset.productId;
        addToCart(productId);
    }
});

// =====================================
// MOBILE MENU
// =====================================

const menuToggle = document.getElementById("menu-toggle");
const navbar = document.querySelector(".navbar");

if (menuToggle && navbar) {
    menuToggle.addEventListener("click", function() {
        navbar.classList.toggle("active");
    });

    navbar.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", function() {
            navbar.classList.remove("active");
        });
    });
}

// =====================================
// INITIALIZATION
// =====================================

document.addEventListener("DOMContentLoaded", async function() {
    updateCartCount();

    await loadProducts();

    console.log("SHOES SHOP loaded successfully!");
});

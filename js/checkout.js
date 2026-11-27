
const CART_KEY = "shoesShopCart";
const WHATSAPP_NUMBER = "21693339714";
const DELIVERY_FEE = 8; // Tarif provisoire

function getCart() {
    try {
        return JSON.parse(localStorage.getItem(CART_KEY)) || [];
    } catch (error) {
        return [];
    }
}

function formatPrice(price) {
    return Number(price).toFixed(3) + " DT";
}

// =====================================
// CART COUNTER
// =====================================

function updateCartCount() {
    const cart = getCart();

    const count = cart.reduce(
        (total, item) => total + Number(item.quantity || 0),
        0
    );

    const element = document.getElementById("cart-count");

    if (element) {
        element.textContent = count;
    }
}

// =====================================
// CHECKOUT SUMMARY
// =====================================

function displayCheckoutSummary() {
    const cart = getCart();
    const container = document.getElementById("checkout-items");

    if (!container) return;

    const subtotal = cart.reduce(
        (total, item) =>
            total + Number(item.price) * Number(item.quantity),
        0
    );

    const subtotalElement =
        document.getElementById("checkout-subtotal");

    const totalElement =
        document.getElementById("checkout-total");

    const submitButton =
        document.querySelector(".place-order-btn");

    if (cart.length === 0) {
        container.innerHTML = `
            <p class="checkout-empty">
                Votre panier est vide.
                <a href="index.html">Découvrir nos produits</a>
            </p>
        `;

        if (subtotalElement) {
            subtotalElement.textContent = formatPrice(0);
        }

        if (totalElement) {
            totalElement.textContent = formatPrice(0);
        }

        if (submitButton) {
            submitButton.disabled = true;
        }

        return;
    }

    if (submitButton) {
        submitButton.disabled = false;
    }

    container.innerHTML = "";

    cart.forEach(item => {
        const row = document.createElement("div");
        row.className = "checkout-product";

        const name = document.createElement("span");
        name.textContent = `${item.name} × ${item.quantity}`;

        const price = document.createElement("strong");
        price.textContent = formatPrice(
            Number(item.price) * Number(item.quantity)
        );

        row.append(name, price);
        container.appendChild(row);
    });

    if (subtotalElement) {
        subtotalElement.textContent = formatPrice(subtotal);
    }

    if (totalElement) {
        totalElement.textContent = formatPrice(
            subtotal + DELIVERY_FEE
        );
    }
}

// =====================================
// CREATE ORDER IN SUPABASE
// =====================================

async function submitOrder(event) {
    event.preventDefault();

    const cart = getCart();
    const form = document.getElementById("checkout-form");
    const messageElement =
        document.getElementById("checkout-message");

    const submitButton =
        document.querySelector(".place-order-btn");

    if (!form || !messageElement) return;

    messageElement.textContent = "";

    if (cart.length === 0) {
        messageElement.textContent = "Votre panier est vide.";
        return;
    }

    if (!form.reportValidity()) {
        return;
    }

    // Empêcher les doubles clics
    if (submitButton && submitButton.disabled) {
        return;
    }

    if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "Enregistrement de la commande...";
    }

    try {
        const customerName =
            document.getElementById("customer-name").value.trim();

        const customerPhone =
            document.getElementById("customer-phone").value.trim();

        const governorate =
            document.getElementById("governorate").value;

        const city =
            document.getElementById("customer-city").value.trim();

        const address =
            document.getElementById("customer-address").value.trim();

        const notes =
            document.getElementById("customer-notes").value.trim();

        // Envoyer uniquement les IDs et les quantités.
        // Le serveur récupère les prix depuis la base.
        const orderItems = cart.map(item => ({
            product_id: item.id,
            quantity: Number(item.quantity)
        }));

        const orderPayload = {
            customer_name: customerName,
            customer_phone: customerPhone,
            customer_email: null,
            governorate: governorate,
            city: city,
            street_address: address,
            notes: notes || null,
            items: orderItems
        };

        // Appeler l'Edge Function
        const { data, error } =
            await supabaseClient.functions.invoke(
                "create-order",
                {
                    body: orderPayload
                }
            );

        if (error) {
            console.error("Erreur Edge Function:", error);
            throw new Error(
                "Impossible d'enregistrer la commande. Veuillez réessayer."
            );
        }

        if (!data || data.success === false) {
            throw new Error(
                data?.error || "La commande n'a pas été enregistrée."
            );
        }

        console.log("Commande enregistrée dans Supabase:", data);

        // Préparer le message WhatsApp après l'enregistrement
        const subtotal = cart.reduce(
            (total, item) =>
                total + Number(item.price) * Number(item.quantity),
            0
        );

        let message = `Bonjour SHOES SHOP !

Ma commande vient d'être enregistrée sur votre site.

INFORMATIONS CLIENT
Nom : ${customerName}
Téléphone : ${customerPhone}
Gouvernorat : ${governorate}
Ville : ${city}
Adresse : ${address}

PRODUITS COMMANDÉS
`;

        cart.forEach((item, index) => {
            message += `
${index + 1}. ${item.name}
Quantité : ${item.quantity}
`;
        });

        message += `
Sous-total estimatif : ${formatPrice(subtotal)}
Livraison : ${formatPrice(DELIVERY_FEE)} (tarif provisoire)
Paiement : À la livraison
`;

        if (notes) {
            message += `
Remarques : ${notes}
`;
        }

        message += `
Merci de confirmer ma commande et les détails de livraison.`;

        const whatsappURL =
            "https://wa.me/" +
            WHATSAPP_NUMBER +
            "?text=" +
            encodeURIComponent(message);

        // Vider le panier après l'enregistrement réussi
        localStorage.removeItem(CART_KEY);

        // Ouvrir WhatsApp
        window.location.href = whatsappURL;

    } catch (error) {
        console.error("Erreur commande:", error);

        messageElement.textContent =
            error.message ||
            "Une erreur est survenue. Veuillez réessayer.";

        if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent = "Confirmer ma commande";
        }
    }
}

// =====================================
// INITIALIZATION
// =====================================

document.addEventListener("DOMContentLoaded", function() {
    updateCartCount();
    displayCheckoutSummary();

    const form = document.getElementById("checkout-form");

    if (form) {
        form.addEventListener("submit", submitOrder);
    }

    console.log("Checkout initialized successfully!");
});

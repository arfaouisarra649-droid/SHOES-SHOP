
// =====================================
// SHOES SHOP - ADMIN DASHBOARD
// =====================================

// DOM ELEMENTS
const totalOrdersElement = document.getElementById("total-orders");
const pendingOrdersElement = document.getElementById("pending-orders");
const totalRevenueElement = document.getElementById("total-revenue");

const logoutButton = document.getElementById("logout-btn");
const refreshOrdersButton = document.getElementById("refresh-orders-btn");
const exportOrdersButton = document.getElementById("export-orders-btn");

const ordersTableBody = document.getElementById("orders-table-body");
const orderSearchInput = document.getElementById("order-search");
const orderStatusFilter = document.getElementById("order-status-filter");

const orderModal = document.getElementById("order-modal");
const orderDetails = document.getElementById("order-details");
const closeOrderModalButton = document.getElementById("close-order-modal");

// =====================================
// ORDER STATUS LABELS
// =====================================

const ORDER_STATUSES = {
    pending: "En attente",
    confirmed: "Confirmée",
    processing: "En préparation",
    shipped: "Expédiée",
    delivered: "Livrée",
    cancelled: "Annulée"
};

// =====================================
// ESCAPE HTML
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
// FORMAT PRICE
// =====================================

function formatPrice(price) {
    return Number(price || 0).toFixed(3) + " DT";
}

// =====================================
// CHECK ADMIN AUTHENTICATION
// =====================================

async function checkAdminAccess() {

    const { data, error } = await supabaseClient.auth.getUser();

    if (error || !data.user) {
        window.location.href = "admin.html";
        return false;
    }

    const { data: profile, error: profileError } = await supabaseClient
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();

    if (profileError || !profile || profile.role !== "admin") {

        await supabaseClient.auth.signOut();

        window.location.href = "admin.html";

        return false;
    }

    return true;
}

// =====================================
// LOAD DASHBOARD STATISTICS
// =====================================

async function loadDashboard() {

    const { data: orders, error } = await supabaseClient
        .from("orders")
        .select("id, total, status");

    if (error) {
        console.error("Orders loading error:", error);
        alert("Impossible de charger les statistiques.");
        return;
    }

    const orderList = orders || [];

    const totalOrders = orderList.length;

    const pendingOrders = orderList.filter(
        order => order.status === "pending"
    ).length;

    // Exclude cancelled orders from revenue
    const totalRevenue = orderList
        .filter(order => order.status !== "cancelled")
        .reduce(
            (sum, order) => sum + Number(order.total || 0),
            0
        );

    if (totalOrdersElement) {
        totalOrdersElement.textContent = totalOrders;
    }

    if (pendingOrdersElement) {
        pendingOrdersElement.textContent = pendingOrders;
    }

    if (totalRevenueElement) {
        totalRevenueElement.textContent = formatPrice(totalRevenue);
    }
}

// =====================================
// DISPLAY ORDERS TABLE
// =====================================

async function loadOrdersTable() {

    if (!ordersTableBody) {
        console.error("orders-table-body not found.");
        return;
    }

    ordersTableBody.innerHTML = `
        <tr>
            <td colspan="7">Chargement des commandes...</td>
        </tr>
    `;

    const { data: orders, error } = await supabaseClient
        .from("orders")
        .select(`
            id,
            order_number,
            customer_name,
            customer_phone,
            governorate,
            city,
            street_address,
            total,
            status
        `)
        .order("created_at", { ascending: false });

    if (error) {

        console.error("Orders table error:", error);

        ordersTableBody.innerHTML = `
            <tr>
                <td colspan="7">Erreur de chargement des commandes.</td>
            </tr>
        `;

        return;
    }

    if (!orders || orders.length === 0) {

        ordersTableBody.innerHTML = `
            <tr>
                <td colspan="7">Aucune commande trouvée.</td>
            </tr>
        `;

        return;
    }

    ordersTableBody.innerHTML = orders.map(order => {

        const status = Object.prototype.hasOwnProperty.call(
            ORDER_STATUSES,
            order.status
        ) ? order.status : "pending";

        const statusOptions = Object.entries(ORDER_STATUSES)
            .map(([value, label]) => `
                <option
                    value="${value}"
                    ${status === value ? "selected" : ""}
                >
                    ${label}
                </option>
            `)
            .join("");

        // Prepare customer WhatsApp number
        const phoneDigits = String(order.customer_phone || "")
            .replace(/\D/g, "");

        const localPhone = phoneDigits.startsWith("216")
            ? phoneDigits.slice(3)
            : phoneDigits;

        return `
           <tr data-status="${status}">
            

                <td>
                    #${escapeHTML(order.order_number ?? "-")}
                </td>

                <td>
                    ${escapeHTML(order.customer_name)}
                </td>

                <td>
                    ${escapeHTML(order.customer_phone)}
                </td>

                <td>
                    ${escapeHTML(order.governorate)},
                    ${escapeHTML(order.city)},
                    ${escapeHTML(order.street_address)}
                </td>

                <td>
                    ${formatPrice(order.total)}
                </td>

                <td>
                    <select
                        class="order-status-select status-${status}"
                        data-order-id="${escapeHTML(order.id)}"
                    >
                        ${statusOptions}
                    </select>
                </td>

                <td>

                    <button
                        type="button"
                        class="view-order-btn"
                        data-order-id="${escapeHTML(order.id)}"
                    >
                        Voir
                    </button>

                    <a
                        href="https://wa.me/216${localPhone}"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="whatsapp-order-btn"
                    >
                        WhatsApp
                    </a>

                </td>

            </tr>
        `;

    }).join("");
}

// =====================================
// VIEW ORDER BUTTON
// =====================================

// Event delegation: works for dynamically loaded orders
if (ordersTableBody) {

    ordersTableBody.addEventListener("click", function(event) {

        const button = event.target.closest(".view-order-btn");

        if (!button) {
            return;
        }

        const orderId = button.dataset.orderId;

        viewOrder(orderId);
    });
}

// =====================================
// ORDER DETAILS
// =====================================

async function viewOrder(orderId) {

    if (!orderModal || !orderDetails) {

        console.error("Order modal elements not found.");

        alert("La fenêtre des détails est introuvable.");

        return;
    }

    orderModal.style.display = "block";

    orderDetails.innerHTML = "Chargement des détails...";

    const { data: order, error: orderError } = await supabaseClient
        .from("orders")
        .select(`
            id,
            order_number,
            customer_name,
            customer_phone,
            customer_email,
            governorate,
            city,
            street_address,
            notes,
            subtotal,
            delivery_fee,
            total,
            payment_method,
            status,
            created_at
        `)
        .eq("id", orderId)
        .single();

    if (orderError) {

        console.error("Order details error:", orderError);

        orderDetails.textContent =
            "Impossible de charger la commande.";

        return;
    }

    const { data: items, error: itemsError } = await supabaseClient
        .from("order_items")
        .select(`
            product_name,
            unit_price,
            quantity,
            line_total
        `)
        .eq("order_id", orderId);

    if (itemsError) {

        console.error("Order items error:", itemsError);

        orderDetails.textContent =
            "Impossible de charger les produits.";

        return;
    }

    const orderItems = items || [];

    const itemsHTML = orderItems.map(item => `
        <tr>

            <td>
                ${escapeHTML(item.product_name)}
            </td>

            <td>
                ${formatPrice(item.unit_price)}
            </td>

            <td>
                ${Number(item.quantity)}
            </td>

            <td>
                ${formatPrice(item.line_total)}
            </td>

        </tr>
    `).join("");

    const statusLabel =
        ORDER_STATUSES[order.status] || escapeHTML(order.status);

    const orderDate = order.created_at
        ? new Date(order.created_at).toLocaleString("fr-FR")
        : "-";

    orderDetails.innerHTML = `

        <div class="order-info">

            <h3>
                Commande #${escapeHTML(order.order_number)}
            </h3>

            <p>
                <strong>Client :</strong>
                ${escapeHTML(order.customer_name)}
            </p>

            <p>
                <strong>Téléphone :</strong>
                ${escapeHTML(order.customer_phone)}
            </p>

            <p>
                <strong>Email :</strong>
                ${escapeHTML(order.customer_email || "-")}
            </p>

            <p>
                <strong>Adresse :</strong>
                ${escapeHTML(order.governorate)},
                ${escapeHTML(order.city)},
                ${escapeHTML(order.street_address)}
            </p>

            <p>
                <strong>Statut :</strong>
                ${statusLabel}
            </p>

            <p>
                <strong>Paiement :</strong>
                ${escapeHTML(order.payment_method)}
            </p>

            <p>
                <strong>Date :</strong>
                ${escapeHTML(orderDate)}
            </p>

            <p>
                <strong>Notes :</strong>
                ${escapeHTML(order.notes || "-")}
            </p>

        </div>

        <h3>Produits commandés</h3>

        <table class="order-items-table">

            <thead>
                <tr>
                    <th>Produit</th>
                    <th>Prix</th>
                    <th>Quantité</th>
                    <th>Total</th>
                </tr>
            </thead>

            <tbody>
                ${
                    itemsHTML ||
                    '<tr><td colspan="4">Aucun produit trouvé.</td></tr>'
                }
            </tbody>

        </table>

        <div class="order-total">

            <p>
                Sous-total :
                ${formatPrice(order.subtotal)}
            </p>

            <p>
                Livraison :
                ${formatPrice(order.delivery_fee)}
            </p>

            <p>
                Total :
                ${formatPrice(order.total)}
            </p>

        </div>
    `;
}

// =====================================
// CLOSE ORDER MODAL
// =====================================

if (closeOrderModalButton) {

    closeOrderModalButton.addEventListener("click", () => {

        orderModal.style.display = "none";

    });
}

// Close modal when clicking outside
if (orderModal) {

    orderModal.addEventListener("click", event => {

        if (event.target === orderModal) {
            orderModal.style.display = "none";
        }

    });
}

// =====================================
// UPDATE ORDER STATUS
// =====================================

if (ordersTableBody) {

    ordersTableBody.addEventListener("change", async function(event) {

        if (!event.target.classList.contains("order-status-select")) {
            return;
        }

        const select = event.target;

        const orderId = select.dataset.orderId;
        
        const newStatus = select.value;

        // Check status validity
        if (!Object.prototype.hasOwnProperty.call(
            ORDER_STATUSES,
            newStatus
        )) {
            alert("Statut invalide.");
            await loadOrdersTable();
            return;
        }

        // Confirm cancellation
        if (newStatus === "cancelled") {

            const confirmed = confirm(
                "Voulez-vous vraiment annuler cette commande ?"
            );

            if (!confirmed) {

                await loadOrdersTable();

                return;
            }
        }

        select.disabled = true;

        const { error } = await supabaseClient
            .from("orders")
            .update({
                status: newStatus
            })
            .eq("id", orderId)
            .select("id, status")
            .single();

        if (error) {

            console.error("Status update error:", error);

            alert(
                "Impossible de modifier le statut. Veuillez réessayer."
            );

            await loadOrdersTable();

            return;
        }

        alert("Statut de la commande modifié avec succès !");

        await loadDashboard();

        await loadOrdersTable();

    });
}

// =====================================
// REFRESH ORDERS
// =====================================

if (refreshOrdersButton) {

    refreshOrdersButton.addEventListener("click", async function() {

        refreshOrdersButton.disabled = true;

        refreshOrdersButton.textContent = "Actualisation...";

        try {

            await loadDashboard();

            await loadOrdersTable();

        } finally {

            refreshOrdersButton.disabled = false;

            refreshOrdersButton.textContent = "↻ Actualiser";

        }

    });

}

// =====================================
// LOGOUT
// =====================================

if (logoutButton) {

    logoutButton.addEventListener("click", async function() {

        const { error } = await supabaseClient.auth.signOut();

        if (error) {

            console.error("Logout error:", error);

            alert("Erreur lors de la déconnexion.");

            return;
        }

        window.location.href = "admin.html";

    });

}

// =====================================
// START DASHBOARD
// =====================================

async function startDashboard() {

    const isAdmin = await checkAdminAccess();

    if (!isAdmin) {
        return;
    }

    await loadDashboard();

    await loadOrdersTable();

}

startDashboard();
// =====================================
// SEARCH AND FILTER ORDERS
// =====================================

function filterOrdersTable() {

    if (!ordersTableBody) return;

    const searchTerm = orderSearchInput
        ? orderSearchInput.value.trim().toLowerCase()
        : "";

    const selectedStatus = orderStatusFilter
        ? orderStatusFilter.value
        : "all";

    const rows = ordersTableBody.querySelectorAll("tr[data-status]");

    rows.forEach(row => {

        const rowText = row.textContent.toLowerCase();

        const matchesSearch = rowText.includes(searchTerm);

        const matchesStatus =
            selectedStatus === "all" ||
            row.dataset.status === selectedStatus;

        row.style.display =
            matchesSearch && matchesStatus ? "" : "none";

    });
}

// Search while typing
if (orderSearchInput) {
    orderSearchInput.addEventListener("input", filterOrdersTable);
}

// Filter when selecting a status
if (orderStatusFilter) {
    orderStatusFilter.addEventListener("change", filterOrdersTable);
}
// =====================================
// EXPORT ORDERS TO CSV
// =====================================

async function exportOrdersCSV() {

    if (!exportOrdersButton) return;

    exportOrdersButton.disabled = true;
    exportOrdersButton.textContent = "Exportation...";

    try {

        const { data: orders, error } = await supabaseClient
            .from("orders")
            .select(`
                order_number,
                customer_name,
                customer_phone,
                customer_email,
                governorate,
                city,
                street_address,
                subtotal,
                delivery_fee,
                total,
                payment_method,
                status,
                notes,
                created_at
            `)
            .order("created_at", { ascending: false });

        if (error) {
            console.error("CSV export error:", error);
            alert("Impossible d'exporter les commandes.");
            return;
        }

        if (!orders || orders.length === 0) {
            alert("Aucune commande à exporter.");
            return;
        }

        const headers = [
            "Numero commande",
            "Client",
            "Telephone",
            "Email",
            "Gouvernorat",
            "Ville",
            "Adresse",
            "Sous-total",
            "Frais livraison",
            "Total",
            "Paiement",
            "Statut",
            "Notes",
            "Date"
        ];

        function escapeCSV(value) {

            let text = String(value ?? "");

            // Prevent CSV formula injection
            if (/^[\s]*[=+\-@]/.test(text)) {
                text = "'" + text;
            }

            return '"' + text.replace(/"/g, '""') + '"';
        }

        const rows = orders.map(order => [
            order.order_number,
            order.customer_name,
            order.customer_phone,
            order.customer_email,
            order.governorate,
            order.city,
            order.street_address,
            order.subtotal,
            order.delivery_fee,
            order.total,
            order.payment_method,
            order.status,
            order.notes,
            order.created_at
        ]);

        const csvContent = [
            headers,
            ...rows
        ]
        .map(row => row.map(escapeCSV).join(";"))
        .join("\r\n");

        // UTF-8 BOM for correct French and Arabic characters in Excel
        const blob = new Blob(
            ["\uFEFF" + csvContent],
            { type: "text/csv;charset=utf-8;" }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;
        link.download = "shoes-shop-commandes.csv";

        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);

        alert("Exportation réussie !");

    } catch (error) {

        console.error("Export error:", error);

        alert("Une erreur est survenue pendant l'exportation.");

    } finally {

        exportOrdersButton.disabled = false;
        exportOrdersButton.textContent = "↓ Exporter CSV";

    }
}

// EXPORT BUTTON EVENT

if (exportOrdersButton) {

    exportOrdersButton.addEventListener(
        "click",
        exportOrdersCSV
    );

}


document.addEventListener("DOMContentLoaded", async () => {

    const container = document.getElementById("shoes-list");

    const { data: category, error: categoryError } =
        await supabaseClient
            .from("categories")
            .select("id")
            .eq("slug", "shoes")
            .single();

    if (categoryError) {
        container.textContent = "Impossible de charger les chaussures.";
        console.error(categoryError);
        return;
    }

    const { data: products, error } =
        await supabaseClient
            .from("products")
            .select("id, name, description, price")
            .eq("category_id", category.id)
            .eq("is_active", true);

    if (error) {
        container.textContent = "Erreur de chargement.";
        console.error(error);
        return;
    }

    if (!products || products.length === 0) {
        container.textContent = "Aucune chaussure disponible.";
        return;
    }

    container.innerHTML = products.map(product => `
        <article class="product-card">

            <h3>${product.name}</h3>

            <p>${product.description ?? ""}</p>

            <p class="product-price">
                ${Number(product.price).toFixed(3)} DT
            </p>

            <button onclick="alert('Le panier sera connecté prochainement !')">
                Ajouter au panier 🛒
            </button>

        </article>
    `).join("");

});

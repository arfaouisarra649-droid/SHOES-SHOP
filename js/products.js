
document.addEventListener("DOMContentLoaded", async () => {
    const categoriesContainer = document.getElementById("categories-list");
    const productsContainer = document.getElementById("products-list");

    // Load categories
    const { data: categories, error: categoriesError } =
        await supabaseClient
            .from("categories")
            .select("id, name")
            .eq("is_active", true);

    if (categoriesError) {
        categoriesContainer.textContent = "Erreur de chargement des catégories.";
        console.error(categoriesError);
    } else {
        categoriesContainer.innerHTML = categories
            .map(category => `<button>${category.name}</button>`)
            .join("");
    }

    // Load products
    const { data: products, error: productsError } =
        await supabaseClient
            .from("products")
            .select("id, name, description, price, categories(name)")
            .eq("is_active", true);

    if (productsError) {
        productsContainer.textContent = "Erreur de chargement des produits.";
        console.error(productsError);
    } else {
        productsContainer.innerHTML = products.length
            ? products.map(product => `
                <article>
                    <h3>${product.name}</h3>
                    <p>${product.description ?? ""}</p>
                    <p>Catégorie : ${product.categories?.name ?? "Non définie"}</p>
                    <p>${Number(product.price).toFixed(3)} DT</p>
                </article>
            `).join("")
            : "<p>Aucun produit disponible.</p>";
    }
});

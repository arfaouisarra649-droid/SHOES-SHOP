
// =====================================
// SHOES SHOP - ADMIN AUTHENTICATION
// =====================================

const loginForm = document.getElementById("admin-login-form");
const loginMessage = document.getElementById("login-message");

async function checkAdminSession() {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error) {
        console.error("Session error:", error);
        return;
    }

    if (data.session) {
        await verifyAdmin(data.session.user);
    }
}

async function verifyAdmin(user) {
    const { data, error } = await supabaseClient
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

    if (error || !data || data.role !== "admin") {
        await supabaseClient.auth.signOut();
        loginMessage.textContent = "Accès réservé à l'administration.";
        return false;
    }

    window.location.href = "admin-dashboard.html";
    return true;
}

loginForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("admin-email").value.trim();
    const password = document.getElementById("admin-password").value;

    loginMessage.textContent = "Connexion en cours...";

    const { data, error } = await supabaseClient.auth.signInWithPassword({
        email,
        password
    });

    if (error) {
        loginMessage.textContent = "Email ou mot de passe incorrect.";
        console.error("Login error:", error);
        return;
    }

    const isAdmin = await verifyAdmin(data.user);

    if (!isAdmin) {
        loginMessage.textContent = "Ce compte n'est pas administrateur.";
    }
});

checkAdminSession();

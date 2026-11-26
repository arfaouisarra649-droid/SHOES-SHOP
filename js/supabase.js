const SUPABASE_URL = "https://edbdansxicttcucwqpua.supabase.co";

const SUPABASE_KEY = "sb_publishable_7_GaXqWuhvPnbLrq-NbWhg_wjal25Dm";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

console.log("Supabase client initialized successfully!");
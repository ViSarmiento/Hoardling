// Paste your Supabase project URL and publishable key here. See README.md, step 1.
// Left empty, the app runs in demo mode: everything is saved in this browser only, and invites are off.
window.HOARD_CONFIG = {
  supabaseUrl: 'https://pleegtsbqsqaqxrlvwoa.supabase.co',
  supabaseAnonKey: 'sb_publishable_XIEttBkSmas-l6nmVI8n3A_-fYEqHDt',  // the publishable key (sb_publishable_...) or legacy anon key; safe to ship, the database rules protect the data. Never the secret key.
  vapidPublicKey: 'BAXXIsKPMN7odfSMJhj0_T-rQi11cwEne5wt22cSjxd1W9mR4Nu_8KeLGxFT1zeqDC0hB7BkuIkFrDgzOdH3e_s'  // public half of the push key; safe to ship
};

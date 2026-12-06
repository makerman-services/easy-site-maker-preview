/* Easy Site Maker (working title) – switches. Safe to edit without rebuilding.
 * ONLY public values belong here (e.g. a Supabase anon/publishable key). Never a secret key. */
window.ESM_CONFIG = {
  auth: {
    enabled: false,              // real sign-in on/off (Supabase Auth, email + password)
    supabaseUrl: '',             // https://<project>.supabase.co
    supabaseAnonKey: '',         // anon / publishable key only
    confirmEmails: false,        // OFF: no confirm emails (T-ALL-35). Flip only after Mal approves emails.
    resetEmails: false           // OFF: no password-reset emails. Same rule.
  },
  pay: {
    testCheckoutUrl: ''          // Stripe TEST-mode Payment Link for the Pro (test) checkout. Test mode only.
  },
  freeHostName: 'easy-site-maker.onrender.com'
};

/* Easy Site Maker (working title) – switches. Safe to edit without rebuilding.
 * ONLY public values belong here (e.g. a Supabase anon/publishable key). Never a secret key. */
window.ESM_CONFIG = {
  auth: {
    enabled: true,               // email+password only. Confirm-email and public sign-ups stay OFF in the dashboard. Reset/confirm email flags below stay false.
    supabaseUrl: 'https://ikzejjlznvzaigbfaeth.supabase.co',
    supabaseAnonKey: 'sb_publishable_ptX_mbKyc6rCRcYN9ejQJQ_NdChIAZa', // publishable key only; never a service-role key
    confirmEmails: false,        // OFF: no confirm emails (T-ALL-35). Flip only after Mal approves emails.
    resetEmails: false           // OFF: no password-reset emails. Same rule.
  },
  pay: {
    testCheckoutUrl: 'https://buy.stripe.com/test_5kQ3cubdR65uaCS5rsdjO00'  // TEST Payment Link only. Never a live link, never a key.
  },
  freeHostName: 'makerman-services.github.io'
};

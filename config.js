/**
 * Public client config (safe to ship — anon / publishable key only).
 * REST base includes /rest/v1/
 */
(function (global) {
  global.DbugConfig = {
    SUPABASE_URL: "https://lsvginqfuejcpqfdccjl.supabase.co/rest/v1/",
    SUPABASE_ANON_KEY: "sb_publishable_F0XPtn22U1CdGwOkWWDAdQ_2DEYDcTa",
    APP_VERSION: "1.0",
    LINKEDIN_URL:
      "https://www.linkedin.com/in/aung-htoo-wai-466466328/",
  };
})(typeof window !== "undefined" ? window : globalThis);

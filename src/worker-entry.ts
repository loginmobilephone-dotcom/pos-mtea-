// Minimal worker entry point for wrangler D1 commands
// This is only used for `wrangler d1 execute` - not deployed
export default {
  async fetch() {
    return new Response("OK");
  },
};
import adapterNode from "@sveltejs/adapter-node";
import adapterNetlify from "@sveltejs/adapter-netlify";

// Pi/EliteDesk deploy stays on adapter-node, unchanged. Netlify build sets
// DEPLOY_TARGET=netlify so the same repo can ship to either host.
const adapter =
  process.env.DEPLOY_TARGET === "netlify" ? adapterNetlify() : adapterNode({ out: "build" });

/** @type {import('@sveltejs/kit').Config} */
const config = {
  kit: {
    adapter,

    // CSP for page renders declared here rather than hand-rolled in a hook.
    // That is what lets script-src drop 'unsafe-inline' — SvelteKit hashes its
    // own inline hydration bootstrap in "hash" mode, so the exemption isn't
    // needed. 'unsafe-inline' is the single thing that most weakens a CSP: it
    // lets ANY injected script run, which is the attack a CSP exists to stop.
    //
    // ALL-OR-NOTHING: Kit's needs_csp() is
    //   !!directive && !directive.some(v => v === 'unsafe-inline')
    // so leaving 'unsafe-inline' anywhere in script-src makes it emit ZERO
    // hashes. A half-migration is worse than not starting.
    //
    // Kit hashes ONLY its own bootstrap — never anything in app.html, because
    // that template is substituted after this header is computed. The theme
    // script that used to sit inline in app.html now lives in
    // static/theme-init.js and loads via <script src>, covered by 'self'.
    // Keep it that way; an inline block there would be silently blocked.
    //
    // style-src keeps 'unsafe-inline': Svelte emits inline styles and app.html
    // uses style="display: contents" wrappers. Only script-src is tightened.
    csp: {
      mode: "hash",
      directives: {
        "default-src": ["self"],
        "script-src": ["self", "https://fleetcount.pibulus.deno.net"],
        "style-src": ["self", "unsafe-inline"],
        "img-src": ["self", "data:", "blob:"],
        "font-src": ["self", "data:"],
        "media-src": ["self", "blob:"],
        "connect-src": ["self", "https://fleetcount.pibulus.deno.net"],
        "worker-src": ["self", "blob:"],
        "manifest-src": ["self"],
        "base-uri": ["self"],
        "form-action": ["self"],
        "frame-ancestors": ["none"],
        "object-src": ["none"],
      },
    },
  },
};

export default config;

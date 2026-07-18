<script>
  import "../app.css";
  import "$lib/styles/theme-variables.css";
  import { onMount, onDestroy } from "svelte";
  import {
    GradientDefs,
    defineMascotThemes,
    ensureMascotThemeStyles,
    setTheme as setMascotTheme,
  } from "$lib/components/mascot";
  import { cryptkeepThemes } from "$lib/mascotThemes.js";
  import { theme, applyTheme } from "$lib";
  import { DEFAULT_THEME } from "$lib/constants.js";

  defineMascotThemes(cryptkeepThemes, { fallback: DEFAULT_THEME });

  $: setMascotTheme($theme);

  let offline = false;
  let installEvent = null;
  let showInstall = false;

  // Family PWA-prompt manners (matches daysay/talktype): only ask after the
  // app has earned it (2nd visit), at most 3 times ever, ≥4 days apart, and
  // always dismissable. First impressions never include a sales pitch.
  const PWA_KEYS = {
    VISITS: "cryptkeep-visits",
    PROMPT_COUNT: "cryptkeep-pwa-prompt-count",
    LAST_PROMPT: "cryptkeep-pwa-last-prompt-date",
  };

  function canPromptInstall() {
    try {
      const visits = parseInt(localStorage.getItem(PWA_KEYS.VISITS) || "0", 10);
      if (visits < 2) return false; // let them use it once first

      const count = parseInt(
        localStorage.getItem(PWA_KEYS.PROMPT_COUNT) || "0",
        10,
      );
      if (count >= 3) return false; // at most 3 asks, ever

      const last = localStorage.getItem(PWA_KEYS.LAST_PROMPT);
      const daysSince = last
        ? (Date.now() - new Date(last).getTime()) / 86400000
        : 999;
      return daysSince >= 4;
    } catch {
      return false;
    }
  }

  function recordPromptShown() {
    try {
      const count = parseInt(
        localStorage.getItem(PWA_KEYS.PROMPT_COUNT) || "0",
        10,
      );
      localStorage.setItem(PWA_KEYS.PROMPT_COUNT, String(count + 1));
      localStorage.setItem(PWA_KEYS.LAST_PROMPT, new Date().toISOString());
    } catch {
      /* ignore */
    }
  }

  onMount(() => {
    ensureMascotThemeStyles();
    applyTheme($theme);

    offline = !navigator.onLine;

    function goOffline() {
      offline = true;
    }
    function goOnline() {
      offline = false;
    }

    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);

    try {
      const visits =
        parseInt(localStorage.getItem(PWA_KEYS.VISITS) || "0", 10) + 1;
      localStorage.setItem(PWA_KEYS.VISITS, String(visits));
    } catch {
      /* ignore */
    }

    function onBeforeInstall(e) {
      e.preventDefault();
      installEvent = e;
      if (canPromptInstall()) {
        showInstall = true;
        recordPromptShown();
      }
    }
    window.addEventListener("beforeinstallprompt", onBeforeInstall);

    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
    };
  });

  async function handleInstall() {
    if (!installEvent) return;
    await installEvent.prompt();
    const { outcome } = await installEvent.userChoice;
    if (outcome === "accepted") {
      showInstall = false;
      installEvent = null;
    }
  }

  function dismissInstall() {
    showInstall = false;
  }
</script>

<svg width="0" height="0" style="position: absolute" aria-hidden="true">
  <defs>
    <GradientDefs />
  </defs>
</svg>

{#if offline}
  <div class="offline-banner">
    You're offline. Encrypt/decrypt won't work, but your last receipt is still
    here.
  </div>
{/if}

{#if showInstall}
  <div class="install-banner">
    <button class="install-cta" on:click={handleInstall}>
      Keep cryptkeep on your home screen
    </button>
    <button
      class="install-dismiss"
      on:click={dismissInstall}
      aria-label="Dismiss install suggestion"
    >
      ×
    </button>
  </div>
{/if}

<slot />

<style>
  .offline-banner {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 100;
    background: #fef3c7;
    border-bottom: 3px solid #000;
    padding: 0.5rem 1rem;
    text-align: center;
    font-size: 0.75rem;
    font-weight: 700;
    color: #1f2937;
  }

  .install-banner {
    position: fixed;
    /* clear the fixed footer — the pill used to sit right on top of it */
    bottom: 5.25rem;
    left: 50%;
    transform: translateX(-50%);
    z-index: 100;
    display: flex;
    align-items: stretch;
    background: #7c3aed;
    color: #fff;
    border: 3px solid #000;
    border-radius: 14px;
    box-shadow: 4px 4px 0px 0px #000;
    overflow: hidden;
    white-space: nowrap;
    transition:
      transform 0.1s ease,
      box-shadow 0.1s ease;
  }
  .install-banner:hover {
    transform: translateX(-50%) translate(-1px, -1px);
    box-shadow: 6px 6px 0px 0px #000;
  }
  .install-cta {
    padding: 0.55rem 1rem 0.55rem 1.25rem;
    font-size: 0.8rem;
    font-weight: 800;
    color: #fff;
    cursor: pointer;
  }
  .install-dismiss {
    padding: 0.55rem 0.8rem;
    font-size: 1rem;
    font-weight: 800;
    line-height: 1;
    color: rgba(255, 255, 255, 0.8);
    border-left: 2px solid rgba(0, 0, 0, 0.35);
    cursor: pointer;
  }
  .install-dismiss:hover {
    color: #fff;
    background: rgba(0, 0, 0, 0.18);
  }
</style>

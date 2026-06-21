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

  onMount(() => {
    ensureMascotThemeStyles();
    applyTheme($theme);

    offline = !navigator.onLine;

    function goOffline() { offline = true; }
    function goOnline() { offline = false; }

    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);

    function onBeforeInstall(e) {
      e.preventDefault();
      installEvent = e;
      showInstall = true;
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
</script>

<svg width="0" height="0" style="position: absolute" aria-hidden="true">
  <defs>
    <GradientDefs />
  </defs>
</svg>

{#if offline}
  <div class="offline-banner">
    You're offline. Encrypt/decrypt won't work, but your last receipt is still here.
  </div>
{/if}

{#if showInstall}
  <button class="install-banner" on:click={handleInstall}>
    Install cryptkeep for quick access
  </button>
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
    bottom: 1rem;
    left: 50%;
    transform: translateX(-50%);
    z-index: 100;
    background: #7c3aed;
    color: #fff;
    border: 3px solid #000;
    border-radius: 14px;
    padding: 0.55rem 1.25rem;
    font-size: 0.8rem;
    font-weight: 800;
    box-shadow: 4px 4px 0px 0px #000;
    cursor: pointer;
    white-space: nowrap;
    transition: transform 0.1s ease, box-shadow 0.1s ease;
  }
  .install-banner:hover {
    transform: translateX(-50%) translate(-1px, -1px);
    box-shadow: 6px 6px 0px 0px #000;
  }
</style>

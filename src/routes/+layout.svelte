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
  import PwaInstallCard from "$lib/components/PwaInstallCard.svelte";

  defineMascotThemes(cryptkeepThemes, { fallback: DEFAULT_THEME });

  $: setMascotTheme($theme);

  let offline = false;

  // Install suggestion lives in the shared PwaInstallCard (chassis kernel) —
  // it owns the family manners: earned after 2 locks, ≤3 asks, 4-day
  // cooldown, dismissable, modal-DNA motion.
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

    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  });
</script>

<svg width="0" height="0" style="position: absolute" aria-hidden="true">
  <defs>
    <GradientDefs />
  </defs>
</svg>

{#if offline}
  <div class="offline-banner" role="status" aria-live="polite">
    Offline right now. New locks wait for a connection; the last receipt stays
    readable.
  </div>
{/if}

<slot />

<PwaInstallCard
  appName="cryptkeep"
  tagline="Lock it before it leaves."
  iconSrc="/icon-192.png"
  storagePrefix="cryptkeep"
/>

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
</style>

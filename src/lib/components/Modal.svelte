<script>
  import { createEventDispatcher, tick } from "svelte";

  export let open = false;
  export let title = "";
  export let surface = "#fbf7ff";

  const dispatch = createEventDispatcher();
  let box;
  let previousFocus;
  let closing = false;

  const prefersReducedMotion = () =>
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  $: if (open) {
    closing = false;
    trapFocus();
  } else if (previousFocus) {
    previousFocus.focus?.();
    previousFocus = null;
  }

  // Play the close-out animation, THEN tell the parent to unmount.
  function close() {
    if (closing) return;
    if (prefersReducedMotion()) {
      dispatch("close");
      return;
    }
    closing = true;
    setTimeout(() => {
      closing = false;
      dispatch("close");
    }, 200);
  }

  function trapFocus() {
    requestAnimationFrame(async () => {
      await tick();
      if (!box || !open) return;
      previousFocus = document.activeElement;
      const focusable = box.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length) focusable[0].focus();
      else box.focus();
    });
  }

  function onKeydown(e) {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
      return;
    }
    if (e.key === "Tab" && box) {
      const focusable = Array.from(
        box.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }
</script>

<svelte:window on:keydown={open ? onKeydown : undefined} />

{#if open}
  <div
    class="overlay"
    class:closing
    role="presentation"
    on:click={close}
    on:keydown={() => {}}
  >
    <div
      bind:this={box}
      class="box"
      class:closing
      role="dialog"
      aria-modal="true"
      aria-label={title}
      tabindex="-1"
      style="--surface: {surface}"
      on:click|stopPropagation
    >
      <button class="x" on:click={close} aria-label="Close">✕</button>
      <div class="body">
        <slot />
      </div>
    </div>
  </div>
{/if}

<style>
  .overlay {
    position: fixed;
    inset: 0;
    z-index: 50;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1rem;
    background: rgba(8, 4, 14, 0.45);
    backdrop-filter: blur(2px);
    animation: fade 0.18s ease-out;
  }
  .overlay.closing {
    animation: fadeOut 0.2s ease-in forwards;
  }
  .box {
    position: relative;
    width: 100%;
    max-width: 420px;
    max-height: 88vh;
    overflow-y: auto;
    border: 4px solid #000;
    border-radius: 24px;
    background: var(--surface, #fbf7ff);
    box-shadow: 6px 6px 0 0 #000;
    padding: 1.6rem 1.4rem 1.35rem;
    animation: fadeUp 0.32s cubic-bezier(0.19, 1, 0.22, 1);
  }
  .box.closing {
    animation: fadeDown 0.2s ease-in forwards;
  }
  .x {
    position: absolute;
    top: 1rem;
    right: 1rem;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 2.75rem;
    height: 2.75rem;
    border: 2px solid #000;
    border-radius: 999px;
    background: #f87171;
    font-weight: 900;
    color: #000;
    line-height: 1;
    transition:
      background 0.15s ease,
      transform 0.15s ease;
  }
  .x:hover {
    background: #ef4444;
    transform: scale(1.08);
  }
  .x:active {
    transform: scale(0.94);
  }
  .x:focus-visible {
    outline: 3px solid #a855f7;
    outline-offset: 2px;
  }
  .body {
    color: #1f2937;
  }

  @keyframes fade {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
  @keyframes fadeOut {
    from {
      opacity: 1;
    }
    to {
      opacity: 0;
    }
  }
  @keyframes fadeUp {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
  @keyframes fadeDown {
    from {
      opacity: 1;
      transform: translateY(0);
    }
    to {
      opacity: 0;
      transform: translateY(10px);
    }
  }

  /* ── Mobile bottom-sheet: full-width docked, rounded-top ── */
  @media (max-width: 639px) {
    .overlay {
      align-items: flex-end;
      padding: 0;
    }
    .box {
      max-width: 100%;
      max-height: 92vh;
      border-radius: 24px 24px 0 0;
      border-bottom-width: 0;
      box-shadow: 0 -6px 0 0 #000;
      padding-bottom: calc(1.35rem + env(safe-area-inset-bottom));
      animation: sheetUp 0.34s cubic-bezier(0.19, 1, 0.22, 1);
    }
    .box.closing {
      animation: sheetDown 0.22s ease-in forwards;
    }
  }
  @keyframes sheetUp {
    from {
      opacity: 0;
      transform: translateY(100%);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
  @keyframes sheetDown {
    from {
      opacity: 1;
      transform: translateY(0);
    }
    to {
      opacity: 0;
      transform: translateY(100%);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .overlay,
    .overlay.closing,
    .box,
    .box.closing {
      animation: none;
    }
  }
</style>

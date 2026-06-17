<script>
  // Shared modal shell for cryptkeep — consistent behavior (Esc + backdrop + ×
  // close, focus trap-ish, fadeUp), keeping the gothic neo-brutalist look
  // (chunky border + hard shadow). Pass a `surface` color for per-modal tint.
  import { createEventDispatcher } from "svelte";

  export let open = false;
  export let title = "";
  export let surface = "#fbf7ff"; // modal-box fill; each modal can override

  const dispatch = createEventDispatcher();
  const close = () => dispatch("close");

  function onKeydown(e) {
    if (e.key === "Escape") close();
  }
</script>

<svelte:window on:keydown={open ? onKeydown : undefined} />

{#if open}
  <div class="overlay" role="presentation" on:click={close}>
    <div
      class="box"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      tabindex="-1"
      style="--surface: {surface}"
      on:click|stopPropagation
      on:keydown|stopPropagation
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
    background: rgba(8, 4, 14, 0.55);
    backdrop-filter: blur(3px);
    animation: fade 0.18s ease-out;
  }
  .box {
    position: relative;
    width: 100%;
    max-width: 420px;
    max-height: 88vh;
    overflow-y: auto;
    border: 4px solid #000;
    border-radius: 20px;
    background: var(--surface, #fbf7ff);
    box-shadow: 6px 6px 0 0 #000;
    padding: 1.6rem 1.4rem 1.35rem;
    animation: fadeUp 0.32s cubic-bezier(0.19, 1, 0.22, 1);
  }
  .x {
    position: absolute;
    top: 1rem;
    right: 1rem;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 2.25rem;
    height: 2.25rem;
    border: 2px solid #000;
    border-radius: 999px;
    background: #f87171;
    font-weight: 900;
    color: #000;
    line-height: 1;
    transition: background 0.15s ease;
  }
  .x:hover {
    background: #ef4444;
  }
  .body {
    color: #1f2937;
  }

  @keyframes fade {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @media (prefers-reduced-motion: reduce) {
    .overlay,
    .box { animation: none; }
  }
</style>

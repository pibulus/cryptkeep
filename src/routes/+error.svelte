<script>
  import { page } from "$app/stores";
  import PageLayout from "$lib/components/layout/PageLayout.svelte";

  $: status = $page.status || 500;
  $: isNotFound = status === 404;
  $: pageTitle = isNotFound
    ? "404 · Vault empty — cryptkeep"
    : `${status} · Lock jammed — cryptkeep`;
  $: heading = isNotFound ? "Vault empty." : "Lock jammed for a beat.";
  $: detail = isNotFound
    ? "Nothing sealed at this address, or the drop already expired."
    : "The vault stayed sealed. Fresh reload ready.";

  function reloadPage() {
    if (typeof window !== "undefined") {
      window.location.reload();
    }
  }
</script>

<PageLayout title={pageTitle} description={detail}>
  <div class="error-stage">
    <div class="error-card" role="region" aria-labelledby="error-heading">
      <div class="error-icon" aria-hidden="true">
        {isNotFound ? "🪦" : "🔐"}
      </div>
      <div class="error-code">{status}</div>
      <h1 id="error-heading" class="error-heading">{heading}</h1>
      <p class="error-msg">{detail}</p>

      <div class="error-actions">
        <a href="/" class="error-home-btn">Back to cryptkeep</a>
        {#if !isNotFound}
          <button type="button" class="error-retry-btn" on:click={reloadPage}>
            Reload page
          </button>
        {/if}
      </div>
    </div>
  </div>
</PageLayout>

<style>
  .error-stage {
    width: 100%;
    max-width: 440px;
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-inline: auto;
  }

  .error-card {
    width: 100%;
    border-radius: 20px;
    border: 4px solid #1e1714;
    background: #fbf1e4;
    box-shadow: 6px 6px 0px 0px #1e1714;
    padding: 2rem 1.75rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.75rem;
    text-align: center;
    animation: card-in 0.35s ease-out;
  }

  .error-icon {
    font-size: 2.6rem;
    line-height: 1;
  }

  .error-code {
    font-family: "SF Mono", "Fira Code", ui-monospace, monospace;
    font-size: 1.75rem;
    font-weight: 900;
    letter-spacing: 0.04em;
    color: #6b21a8;
    line-height: 1;
  }

  .error-heading {
    margin: 0.15rem 0 0;
    font-size: clamp(1.6rem, 4vw, 2rem);
    font-weight: 900;
    letter-spacing: -0.02em;
    line-height: 1.15;
    color: #1e1714;
    text-wrap: balance;
  }

  .error-msg {
    font-size: 0.92rem;
    font-weight: 600;
    color: #4a3f54;
    text-align: center;
    line-height: 1.55;
    max-width: 30ch;
    text-wrap: pretty;
  }

  .error-actions {
    width: 100%;
    margin-top: 0.5rem;
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
  }

  .error-home-btn {
    width: 100%;
    min-height: 46px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 14px;
    border: 3px solid #1e1714;
    background: #6b21a8;
    padding: 0.75rem 1rem;
    font-size: 0.92rem;
    font-weight: 800;
    color: #fffef7;
    box-shadow: 3px 3px 0px 0px #1e1714;
    text-align: center;
    text-decoration: none;
    transition:
      transform 0.12s ease,
      box-shadow 0.12s ease,
      background-color 0.12s ease;
  }

  .error-home-btn:hover {
    background: #581c87;
    transform: translate(-1px, -1px);
    box-shadow: 4px 4px 0px 0px #1e1714;
  }

  .error-home-btn:active {
    transform: translate(1px, 1px);
    box-shadow: 2px 2px 0px 0px #1e1714;
  }

  .error-home-btn:focus-visible,
  .error-retry-btn:focus-visible {
    outline: 3px solid #1e1714;
    outline-offset: 3px;
  }

  .error-retry-btn {
    width: 100%;
    min-height: 44px;
    border-radius: 14px;
    border: 3px solid #1e1714;
    background: #fffef7;
    padding: 0.65rem 1rem;
    font-size: 0.88rem;
    font-weight: 800;
    color: #1e1714;
    box-shadow: 3px 3px 0px 0px #1e1714;
    cursor: pointer;
    transition:
      transform 0.12s ease,
      box-shadow 0.12s ease,
      background-color 0.12s ease;
  }

  .error-retry-btn:hover {
    background: #f3e8ff;
    transform: translate(-1px, -1px);
    box-shadow: 4px 4px 0px 0px #1e1714;
  }

  @keyframes card-in {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .error-card {
      animation: none;
    }
    .error-home-btn,
    .error-retry-btn {
      transition: none;
    }
  }
</style>

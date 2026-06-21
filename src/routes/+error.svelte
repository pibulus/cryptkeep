<script>
  import { page } from "$app/stores";
  import PageLayout from "$lib/components/layout/PageLayout.svelte";
  import AnimatedTitle from "$lib/components/AnimatedTitle.svelte";
</script>

<PageLayout>
  <div class="flex w-full flex-col items-center gap-5">
    <AnimatedTitle
      title="something went wrong"
      subtitle="The page you're looking for doesn't exist, or the file has expired, or something's broken. Try again?"
    />

    <div class="error-card">
      <div class="error-icon">🪦</div>
      <div class="error-code">
        {#if $page.status}
          {$page.status}
        {/if}
      </div>
      <p class="error-msg">
        {#if $page.error?.message}
          {$page.error.message}
        {:else if $page.status === 404}
          Nothing here. The file may have expired or the link may be wrong.
        {:else}
          Something broke. Try refreshing.
        {/if}
      </p>
      <a href="/" class="error-home-btn">Back to cryptkeep</a>
    </div>
  </div>
</PageLayout>

<style>
  .error-card {
    width: 100%;
    border-radius: 20px;
    border: 4px solid #000;
    background: #fff;
    box-shadow: 6px 6px 0px 0px #000;
    padding: 1.75rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.75rem;
    animation: card-in 0.4s ease-out;
  }
  .error-icon {
    font-size: 2.5rem;
    line-height: 1;
  }
  .error-code {
    font-family: "SF Mono", "Fira Code", monospace;
    font-size: 2rem;
    font-weight: 900;
    color: #7c3aed;
  }
  .error-msg {
    font-size: 0.8rem;
    font-weight: 600;
    color: #6b7280;
    text-align: center;
    line-height: 1.5;
    max-width: 28ch;
  }
  .error-home-btn {
    width: 100%;
    border-radius: 14px;
    border: 3px solid #000;
    background: #a855f7;
    padding: 0.7rem 1rem;
    font-size: 0.85rem;
    font-weight: 800;
    color: #fff;
    text-shadow: 1px 1px 0px #000;
    box-shadow: 3px 3px 0px 0px #000;
    text-align: center;
    text-decoration: none;
    transition: transform 0.1s ease, box-shadow 0.1s ease;
  }
  .error-home-btn:hover {
    transform: translate(-1px, -1px);
    box-shadow: 4px 4px 0px 0px #000;
  }

  @keyframes card-in {
    from { opacity: 0; transform: translateY(8px); }
    to { opacity: 1; transform: translateY(0); }
  }
</style>

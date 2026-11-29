<script>
  import FooterCharm from "$lib/components/FooterCharm.svelte";

  export let title = "cryptkeep — zero-trust local vault";
  export let description =
    "Encrypt a file in your browser with AES-256 and a memorable passphrase. Zero-knowledge.";
  export let footerYear = new Date().getFullYear();
  export let appName = "cryptkeep";
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="description" content={description} />
</svelte:head>

<a class="skip-link" href="#main-content">Skip to content</a>

<div
  class="bg-gradient-mesh page-shell grid min-h-[100dvh] gap-8 px-4 py-6 pb-16 pt-[clamp(4rem,12vh,8rem)] font-sans text-gray-800 antialiased sm:px-6 md:px-10 md:pt-[clamp(3rem,10vh,9rem)] lg:pb-16"
>
  <main
    id="main-content"
    class="mx-auto flex w-full max-w-md flex-col items-center pb-24 sm:max-w-lg md:max-w-2xl"
  >
    <slot />
  </main>

  <footer
    class="ds-app-footer footer-text fixed bottom-0 left-0 right-0 z-10 box-border border-t pb-2 pt-3 text-center text-xs sm:pb-4 sm:pt-5 px-4 sm:px-6 md:px-8"
  >
    <div
      class="footer-row mx-auto flex w-full flex-row items-center justify-between gap-2 sm:gap-3"
    >
      <div
        class="copyright relative z-0 flex min-w-0 shrink items-center whitespace-nowrap"
        title="© {footerYear} {appName} — made by pablo. in Melbourne"
      >
        <span class="footer-copy shrink-0 text-sm font-medium tracking-normal">
          © {footerYear}
          {appName}
        </span>
        <span class="footer-dot mx-2 shrink-0">•</span>
        <span class="footer-sig flex min-w-0 items-center text-sm font-light">
          <a
            class="footer-name shrink-0 font-bold lowercase tracking-tight text-[#1e1714] no-underline transition-colors hover:text-[#ff5ca8]"
            href="https://madebypablo.app"
            target="_blank"
            rel="noopener noreferrer"
            >made by pablo<span class="font-black text-[#ff5ca8]">.</span></a
          >
          <FooterCharm charms={["❤️", "🔐", "🗝️"]} />
          <span class="footer-place shrink-0">in Melbourne</span>
        </span>
      </div>
      <div class="relative z-10 flex shrink-0 items-center">
        <slot name="footer-buttons" />
      </div>
    </div>
  </footer>
</div>

<style>
  .page-shell {
    /* reserve room for the fixed footer (matches ZipList's tuned values) */
    padding-bottom: calc(5rem + env(safe-area-inset-bottom));
  }

  @media (max-width: 640px) {
    .page-shell {
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
      min-height: 100dvh;
      padding-top: max(
        env(safe-area-inset-top),
        clamp(4rem, 10svh, 5.5rem)
      ) !important;
      padding-bottom: max(
        6rem,
        calc(env(safe-area-inset-bottom) + 5.5rem)
      ) !important;
    }

    footer {
      padding-top: 0.5rem;
      padding-bottom: max(0.5rem, env(safe-area-inset-bottom));
    }

    footer .footer-row {
      gap: 0.75rem;
    }
  }

  @media (min-width: 1024px) {
    .page-shell {
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
      padding-top: clamp(3rem, 10vh, 9rem) !important;
      padding-bottom: 10vh !important;
    }
  }

  .bg-gradient-mesh {
    background-color: var(--ds-bg, #f3e8ff);
    background-image:
      radial-gradient(
        circle at 20% 10%,
        var(--ds-bg-2, #fce7f3),
        transparent 55%
      ),
      radial-gradient(
        circle at 80% 90%,
        var(--ds-bg-2, #fce7f3),
        transparent 55%
      );
  }

  .ds-app-footer {
    overflow: visible;
    background: rgba(var(--ds-footer-surface-rgb, 255, 255, 255), 0.82);
    border-color: var(--footer-border-color, #1e1714);
    border-top: 2px solid var(--footer-border-color, #1e1714);
    padding-bottom: max(0.5rem, env(safe-area-inset-bottom));
    /* Fleet-standard frosted footer (2026-07-21) — same values across
       ziplist / talktype / daysay / riffrap / dr_shrink and friends.
       Declared in CSS rather than a backdrop-blur-* utility so it can't be
       dropped by a later class shuffle. 3px was too weak to frost anything;
       14px + saturation is what makes it read as glass, not a thin veil. */
    -webkit-backdrop-filter: blur(14px) saturate(1.5);
    backdrop-filter: blur(14px) saturate(1.5);
  }

  /* No backdrop-filter support: go nearly opaque. The translucency
     only earns its keep when a blur is actually frosting behind it. */
  @supports not (backdrop-filter: blur(1px)) {
    .ds-app-footer {
      background: rgba(var(--ds-footer-surface-rgb, 255, 246, 230), 0.97);
    }
  }

  /* resting footer text color — tokenized so it stays readable on every theme */
  .footer-text {
    color: var(--footer-text-color, #4b5563);
  }

  .footer-dot {
    color: var(--footer-dot-color, var(--ds-accent-color, #c026d3));
  }

  .copyright,
  .footer-sig {
    overflow: visible;
  }

  @media (min-width: 640px) and (max-width: 899px) {
    .copyright .footer-copy {
      display: none;
    }
  }

  @media (min-width: 640px) and (max-width: 767px) {
    .copyright .footer-dot {
      margin-left: 0.375rem;
      margin-right: 0.375rem;
    }
  }

  @media (max-width: 639px) {
    .copyright .footer-copy,
    .copyright .footer-dot {
      display: none;
    }

    .copyright .footer-name,
    .copyright .footer-place {
      position: absolute;
      width: 1px;
      height: 1px;
      margin: 0;
      padding: 0;
      overflow: hidden;
      white-space: nowrap;
      clip-path: inset(50%);
    }

    .copyright {
      font-size: 0.78rem;
    }

    .copyright .footer-sig {
      font-size: 1.35rem;
    }

    .copyright :global(.footer-charm) {
      padding: 0.3rem 0.45rem;
    }
  }

  .skip-link {
    position: fixed;
    left: -9999px;
    top: 0.75rem;
    z-index: 60;
    padding: 0.6rem 1.1rem;
    background: #1e1714;
    color: #fffef7;
    font-size: 0.85rem;
    font-weight: 800;
    text-decoration: none;
    border-radius: 0.65rem;
    border: 2px solid #fffef7;
    box-shadow: 3px 3px 0 0 #7e22ce;
  }
  .skip-link:focus {
    left: 0.75rem;
  }
</style>

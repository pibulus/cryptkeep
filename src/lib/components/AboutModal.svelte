<script>
  import Modal from "./Modal.svelte";
  import DisplayMascot from "./mascot/DisplayMascot.svelte";
  export let open = false;
</script>

<Modal {open} title="About cryptkeep" surface="#fdf2f8" on:close>
  <div class="space-y-4">
    <div class="flex items-center gap-3">
      <div
        class="flex h-11 w-11 flex-none items-center justify-center rounded-full border-2 border-black bg-white shadow-[2px_2px_0px_0px_#000]"
      >
        <DisplayMascot size="30px" character="gravestone" seed={28} />
      </div>
      <h2 class="text-2xl font-black text-black">About cryptkeep</h2>
    </div>

    <div class="rounded-xl border-2 border-black bg-white p-4">
      <p class="text-sm font-medium leading-relaxed text-gray-700">
        A zero-knowledge file locker. Your file is encrypted in your browser
        before it's stored, so the server only ever sees scrambled bytes. The
        key lives in the link — decryption happens on the fly, in the browser.
      </p>
    </div>

    <div class="space-y-2">
      <h3 class="text-sm font-black text-black">Why bother?</h3>
      <ul class="space-y-1.5 text-xs font-bold text-gray-700">
        <li class="flex items-start gap-2">
          <span class="text-purple-700" aria-hidden="true">✦</span> Most hosts can read whatever you
          upload. cryptkeep can't — the bytes are already encrypted.
        </li>
        <li class="flex items-start gap-2">
          <span class="text-purple-700" aria-hidden="true">✦</span> The key sits in the URL hash
          (<span class="font-mono">#</span>), which browsers never send to the server.
        </li>
        <li class="flex items-start gap-2">
          <span class="text-purple-700" aria-hidden="true">✦</span> Files self-destruct on a timer.
          Lose the link and it's gone — that's a feature.
        </li>
      </ul>
    </div>

    <div
      class="border-l-4 border-purple-400 py-1 pl-4 text-sm font-extrabold italic text-gray-600"
    >
      "Your keys, your bytes, your business."
    </div>

    <div class="space-y-2">
      <h3 class="text-sm font-black text-black">Fair questions</h3>

      <details class="faq-item">
        <summary class="faq-q">Safer than Google Drive or Dropbox?</summary>
        <p class="faq-a">
          For privacy — yes, and it's math, not marketing. Big-cloud hosts
          hold the encryption keys, so they (and anyone who breaches or
          subpoenas them) can read your files. Here the key is made in your
          browser and never sent, so the server holds bytes nobody can read —
          including the person running it. For permanence — no: big clouds
          keep files forever, this one deletes them on purpose. It's a dead
          drop, not an archive.
        </p>
      </details>

      <details class="faq-item">
        <summary class="faq-q">What does the server actually see?</summary>
        <p class="faq-a">
          Encrypted bytes, a file size, and a delete-by date. No accounts, no
          names, no email, no analytics, no cookies. There's nothing here to
          leak.
        </p>
      </details>

      <details class="faq-item">
        <summary class="faq-q">How big, how long?</summary>
        <p class="faq-a">
          Up to 250 MB per lock — drop several files and they become one zip
          with one key. Everything auto-deletes after 14 days; the receipt
          shows the exact date.
        </p>
      </details>

      <details class="faq-item">
        <summary class="faq-q">What if I lose the key?</summary>
        <p class="faq-a">
          Gone forever. No reset, no recovery, no backdoor — that's the whole
          promise. The receipt offers the key as a downloadable file so it can
          live somewhere safe.
        </p>
      </details>

      <details class="faq-item">
        <summary class="faq-q">What about abuse?</summary>
        <p class="faq-a">
          Links are unlisted, uploads are rate-limited, and everything
          self-destructs in 14 days. Nobody can read what's stored — but a
          reported link can still be deleted by its id, without ever looking
          inside. Report one via GitHub below.
        </p>
      </details>
    </div>

    <p class="flex items-start gap-1.5 text-xs font-bold leading-relaxed text-gray-600">
      <span aria-hidden="true">🔒</span>
      <span>Local-first by design — encryption happens in your browser. The key
        never leaves your link.</span>
    </p>

    <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
      <p class="text-[10px] font-bold text-gray-500">Made with ☕ in Melbourne</p>
      <div class="flex items-center gap-1.5">
        <a
          href="https://github.com/pibulus"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border-2 border-black bg-white px-2.5 text-[11px] font-extrabold text-gray-700 shadow-[2px_2px_0px_0px_#000] transition-transform hover:-translate-y-0.5 hover:bg-purple-100 active:translate-y-0"
          aria-label="Pablo on GitHub"
        >
          <span aria-hidden="true">🐙</span>
          <span>GitHub</span>
        </a>
        <a
          href="https://ko-fi.com/madebypablo"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border-2 border-black bg-white px-2.5 text-[11px] font-extrabold text-gray-700 shadow-[2px_2px_0px_0px_#000] transition-transform hover:-translate-y-0.5 hover:bg-pink-100 active:translate-y-0"
          aria-label="Support on Ko-fi"
        >
          <span aria-hidden="true">☕</span>
          <span>Ko-fi</span>
        </a>
      </div>
    </div>
  </div>
</Modal>

<style>
  .faq-item {
    border: 2px solid #000000;
    border-radius: 12px;
    background: #ffffff;
    padding: 0;
    overflow: hidden;
  }

  .faq-q {
    cursor: pointer;
    font-size: 0.78rem;
    font-weight: 800;
    color: #1f2937;
    padding: 0.65rem 0.85rem;
    list-style: none;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 44px;
    transition: background 0.2s ease;
  }

  .faq-q::before {
    content: "✦";
    color: #9333ea;
    flex-shrink: 0;
  }

  .faq-q:hover {
    background: rgba(147, 51, 234, 0.06);
  }

  .faq-item[open] .faq-q {
    border-bottom: 2px dashed rgba(147, 51, 234, 0.25);
  }

  .faq-q::-webkit-details-marker {
    display: none;
  }

  .faq-a {
    font-size: 0.75rem;
    font-weight: 600;
    line-height: 1.55;
    color: #4b5563;
    padding: 0.6rem 0.85rem 0.75rem;
    margin: 0;
  }
</style>

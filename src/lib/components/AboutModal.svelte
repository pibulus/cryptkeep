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
      <h3 class="text-2xl font-black text-black">About cryptkeep</h3>
    </div>

    <div class="rounded-xl border-2 border-black bg-white p-4">
      <p class="text-sm font-medium leading-relaxed text-gray-700">
        A zero-knowledge file locker. Your file is encrypted in your browser
        before it's stored, so the server only ever sees scrambled bytes. The
        key lives in the link — decryption happens on the fly, in the browser.
      </p>
    </div>

    <div class="space-y-2">
      <h4 class="text-sm font-black text-black">Why bother?</h4>
      <ul class="space-y-1.5 text-xs font-bold text-gray-700">
        <li class="flex items-start gap-2">
          <span class="text-purple-600">✦</span> Most hosts can read whatever you
          upload. cryptkeep can't — the bytes are already encrypted.
        </li>
        <li class="flex items-start gap-2">
          <span class="text-purple-600">✦</span> The key sits in the URL hash
          (<span class="font-mono">#</span>), which browsers never send to the server.
        </li>
        <li class="flex items-start gap-2">
          <span class="text-purple-600">✦</span> Files self-destruct on a timer.
          Lose the link and it's gone — that's a feature.
        </li>
      </ul>
    </div>

    <div
      class="border-l-4 border-purple-400 py-1 pl-4 text-sm font-extrabold italic text-gray-600"
    >
      "Your keys, your bytes, your business."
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

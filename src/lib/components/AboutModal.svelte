<script>
  import Modal from "./Modal.svelte";
  export let open = false;
</script>

<Modal {open} title="About cryptkeep" surface="#fdf2f8" on:close>
  <div class="space-y-4">
    <h3 class="text-2xl font-black text-black">About cryptkeep</h3>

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

    <div class="flex items-end justify-between pt-2">
      <p class="text-[10px] font-bold text-gray-500">Made with ☕ in Melbourne</p>
      <div class="flex items-center gap-1.5 text-[10px] font-extrabold text-gray-600">
        <span>❤️</span>
        <a
          href="https://github.com/pibulus"
          target="_blank"
          rel="noopener noreferrer"
          class="underline hover:text-pink-600"
        >
          Pablo / Pibulus
        </a>
      </div>
    </div>
  </div>
</Modal>

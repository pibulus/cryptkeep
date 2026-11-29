<script>
  import Modal from "./Modal.svelte";
  import { createEventDispatcher } from "svelte";
  export let open = false;
  const dispatch = createEventDispatcher();
</script>

<Modal {open} title="Welcome to cryptkeep" surface="#ffffa8" on:close>
  <div class="space-y-4">
    <h2
      class="text-center text-3xl font-black leading-tight tracking-tight text-black"
    >
      cryptkeep is tight. <br /> locked up out of sight.
    </h2>

    <div class="mt-4 space-y-3 text-sm font-bold text-gray-800">
      <p class="rounded-xl border-2 border-black bg-white/70 p-3 leading-relaxed">
        <span aria-hidden="true">🔒</span> <strong>Zero-knowledge</strong> — your file is encrypted in your browser
        with AES-256 before it ever leaves. The key never touches the server.
      </p>
      <p class="rounded-xl border-2 border-black bg-white/70 p-3 leading-relaxed">
        <span aria-hidden="true">🔑</span> <strong>Memorable keys</strong> — you get a few real words, easy to copy,
        impossible to brute-force. The whole key lives in the link.
      </p>
      <p class="rounded-xl border-2 border-black bg-white/70 p-3 leading-relaxed">
        <span aria-hidden="true">⚰️</span> <strong>No recovery</strong> — lose the passphrase and it's gone forever.
        No backdoors, no resets. That's the promise.
      </p>
    </div>

    <p class="py-1 text-center text-base font-extrabold text-purple-700">
      Locked on the way up. Quietly opened on the way down.
    </p>

    <button
      type="button"
      class="w-full rounded-xl border-4 border-black bg-purple-400 py-3 text-lg font-black text-black shadow-[3px_3px_0px_0px_#000] hover:bg-purple-500"
      on:click={() => dispatch("close")}
    >
      let's lock <span aria-hidden="true">🔐</span>
    </button>
  </div>
</Modal>

<script>
  import Modal from "./Modal.svelte";
  import { DisplayMascot } from "./mascot";
  import { theme, applyTheme } from "$lib";
  import { THEME_LIST } from "$lib/constants.js";
  import { createEventDispatcher } from "svelte";

  export let open = false;
  export let wordCount = 4;

  const dispatch = createEventDispatcher();
  const setWordCount = (n) => dispatch("setWordCount", n);

  const WORD_OPTIONS = [
    {
      n: 4,
      label: "4 words",
      tag: "Recommended",
      blurb: "Fast to type and remember. Plenty strong for normal uploads.",
    },
    {
      n: 6,
      label: "6 words",
      blurb: "Extra muscle. Good for sensitive credentials and logs.",
    },
    {
      n: 8,
      label: "8 words",
      tag: "Paranoid",
      blurb: "Absurd entropy. Long to type, basically uncrackable.",
    },
  ];
</script>

<Modal {open} title="Options" surface="#fbf7ff" on:close>
  <div class="space-y-4">
    <h2 class="text-2xl font-black text-black">Options</h2>

    <!-- Passphrase complexity -->
    <div class="flex flex-col gap-2 rounded-xl border-2 border-black bg-white p-4">
      <span class="text-xs font-black uppercase text-gray-500">Passphrase</span>
      {#each WORD_OPTIONS as opt, i}
        {#if i > 0}<div class="my-1 border-t border-gray-200"></div>{/if}
        <label class="flex cursor-pointer items-center gap-3">
          <input
            type="radio"
            name="words"
            checked={wordCount === opt.n}
            on:change={() => setWordCount(opt.n)}
            class="h-5 w-5 border-2 border-black accent-purple-600"
          />
          <div>
            <span class="block text-sm font-black">
              {opt.label}
              {#if opt.tag}
                <span
                  class="ml-1 text-xs {opt.tag === 'Paranoid'
                    ? 'text-[#9b2c43]'
                    : 'text-purple-700'}">({opt.tag})</span
                >
              {/if}
            </span>
            <span class="text-xs font-semibold text-gray-500">{opt.blurb}</span>
          </div>
        </label>
      {/each}
    </div>

    <!-- Theme / vibe — mini gravestone per theme -->
    <div class="flex flex-col gap-2 rounded-xl border-2 border-black bg-white p-4">
      <span class="text-xs font-black uppercase text-gray-500">Vibe</span>
      <div class="mt-1 grid grid-cols-4 gap-2" role="group" aria-label="Vibe">
        {#each THEME_LIST as t, index}
          <button
            type="button"
            class="relative flex flex-col items-center justify-center rounded-xl border-2 border-black p-2 shadow-[2px_2px_0px_0px_#000] transition-all hover:bg-gray-50 active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_0px_#000] {$theme ===
            t.id
              ? 'border-purple-500 bg-purple-50'
              : 'bg-[#fffdf5]'}"
            on:click={() => applyTheme(t.id)}
            title={t.label}
            aria-label="Choose {t.label} vibe"
            aria-pressed={$theme === t.id}
          >
            <div class="flex h-10 w-10 items-center justify-center">
              <DisplayMascot
                theme={t.id}
                character="gravestone"
                size="36px"
                seed={index * 1000 + 12345}
                disableJsAnimation={true}
              />
            </div>
            <span class="mt-1 text-[10px] font-black leading-none text-black"
              >{t.label}</span
            >
            {#if $theme === t.id}
              <div
                class="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full border border-black bg-purple-400 text-[9px] font-black text-black"
                aria-hidden="true"
              >
                ✓
              </div>
            {/if}
          </button>
        {/each}
      </div>
    </div>

    <button
      type="button"
      class="mt-1 w-full rounded-xl border-4 border-black bg-emerald-400 py-3 text-base font-black text-black shadow-[3px_3px_0px_0px_#000] hover:bg-emerald-500"
      on:click={() => dispatch("close")}
    >
      done
    </button>
  </div>
</Modal>

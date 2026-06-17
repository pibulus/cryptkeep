<script>
  import { onMount } from "svelte";
  import { Mascot } from "$lib/components/mascot";
  import PageLayout from "$lib/components/layout/PageLayout.svelte";
  import AnimatedTitle from "$lib/components/AnimatedTitle.svelte";
  import FooterComponent from "$lib/components/FooterComponent.svelte";
  import IntroModal from "$lib/components/IntroModal.svelte";
  import AboutModal from "$lib/components/AboutModal.svelte";
  import OptionsModal from "$lib/components/OptionsModal.svelte";
  import {
    encryptFile,
    decryptFile
  } from "$lib/services/encryptionService.js";
  import { theme } from "$lib";

  let mascot;
  let dragOver = false;
  let busy = false;
  let busyLabel = "Securing…";
  let error = "";
  
  // State for upload success
  let secureLink = "";
  let passphrase = "";
  let fileId = "";
  let ttlDays = null;
  let isRetrieving = false;
  let copied = false;

  // Modal states
  let showIntro = false;
  let showAbout = false;
  let showOptions = false;
  let wordCount = 4; // Passphrase word count (4, 6, 8)
  
  // Parse hash parameters for retrieval & load onboarding settings
  onMount(() => {
    const hash = window.location.hash.slice(1);
    if (hash) {
      const params = new URLSearchParams(hash);
      const id = params.get("id");
      const key = params.get("key");
      if (id && key) {
        fileId = id;
        passphrase = key;
        isRetrieving = true;
      }
    }

    const hasSeenIntro = localStorage.getItem("cryptkeep:seen_intro");
    if (!hasSeenIntro) {
      showIntro = true;
    }

    const savedWordCount = localStorage.getItem("cryptkeep:word_count");
    if (savedWordCount !== null) {
      wordCount = Number.parseInt(savedWordCount, 10);
    }
  });

  function closeIntro() {
    showIntro = false;
    localStorage.setItem("cryptkeep:seen_intro", "true");
  }

  function setWordCount(count) {
    wordCount = count;
    localStorage.setItem("cryptkeep:word_count", String(count));
  }

  async function handleUpload(file) {
    error = "";
    busy = true;
    busyLabel = "Encrypting…";
    mascot?.startThinking();

    try {
      // 1. Encrypt client-side using Web Crypto and user's wordCount settings
      const { encryptedBlob, passphrase: key } = await encryptFile(file, wordCount);
      passphrase = key;

      // 2. Upload encrypted blob
      busyLabel = "Uploading…";
      const formData = new FormData();
      formData.append("file", encryptedBlob, "encrypted.bin");

      const response = await fetch("/api/files", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Server rejected upload");
      }

      const data = await response.json();
      fileId = data.id;
      ttlDays = data.ttlDays || null;

      // Build link with key in hash (never sent to server!)
      secureLink = `${window.location.origin}/#id=${fileId}&key=${passphrase}`;
      copied = false;
      mascot?.react(10);
    } catch (e) {
      error = e.message;
    }

    busy = false;
    mascot?.stopThinking();
  }

  async function handleDownload() {
    error = "";
    busy = true;
    busyLabel = "Downloading…";
    mascot?.startThinking();

    try {
      // 1. Fetch encrypted blob
      const response = await fetch(`/api/files?id=${fileId}`);
      if (!response.ok) {
        throw new Error("Encrypted file not found or expired");
      }

      const arrayBuffer = await response.arrayBuffer();

      // 2. Decrypt in-browser
      busyLabel = "Decrypting…";
      const { fileBlob, name } = await decryptFile(arrayBuffer, passphrase);

      // 3. Download
      const url = URL.createObjectURL(fileBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      
      mascot?.react(5);
    } catch (e) {
      error = e.message;
    }

    busy = false;
    mascot?.stopThinking();
  }

  function onDrop(e) {
    e.preventDefault();
    dragOver = false;
    if (e.dataTransfer.files.length) {
      handleUpload(e.dataTransfer.files[0]);
    }
  }

  function onPick(e) {
    if (e.target.files.length) {
      handleUpload(e.target.files[0]);
    }
    e.target.value = "";
  }

  function copyToClipboard() {
    navigator.clipboard.writeText(secureLink);
    copied = true;
    setTimeout(() => (copied = false), 2000);
  }

  function clearSession() {
    window.location.hash = "";
    secureLink = "";
    passphrase = "";
    fileId = "";
    isRetrieving = false;
  }

  // Lock body scroll when modals are visible
  $: if (typeof document !== "undefined") {
    if (showIntro || showAbout || showOptions) {
      document.body.classList.add("modal-open");
    } else {
      document.body.classList.remove("modal-open");
    }
  }
</script>

<svelte:head>
  <title>cryptkeep — encrypt anything, zero-knowledge</title>
</svelte:head>

<PageLayout>
  <div class="flex w-full flex-col items-center gap-5">
    <div class="mascot-slot">
      {#if isRetrieving}
        <Mascot
          bind:this={mascot}
          character="gravestone"
          accessory="sombrero"
          theme={$theme}
          {busy}
          ariaLabel="cryptkeep — decrypt file"
          on:activate={handleDownload}
        />
      {:else}
        <Mascot
          bind:this={mascot}
          character="gravestone"
          accessory="none"
          theme={$theme}
          {busy}
          ariaLabel="cryptkeep — choose file"
          on:activate={() => document.getElementById("file-input")?.click()}
        />
      {/if}
    </div>

    {#if isRetrieving}
      <AnimatedTitle title="cryptkeep" subtitle="Encrypted file detected. Click the mascot or button below to decrypt and download it." />
      
      <button class="dl-btn" disabled={busy} on:click={handleDownload}>
        {#if busy}{busyLabel}{:else}Decrypt & Download File{/if}
      </button>

      <button class="text-xs font-bold text-gray-500 hover:text-black underline mt-2" on:click={clearSession}>
        Upload another file
      </button>
    {:else if secureLink}
      <AnimatedTitle
        title="secured!"
        subtitle={`Your file is locked and uploaded. The key lives only in the link below — lose it and it's gone forever.${ttlDays ? ` Auto-deletes in ${ttlDays} days.` : ""}`}
      />
      
      <div class="w-full space-y-4">
        <!-- Passphrase & Link box -->
        <div class="rounded-2xl border-4 border-black bg-white p-5 shadow-[6px_6px_0px_0px_#000] space-y-3">
          <div>
            <span class="text-xs font-extrabold uppercase text-gray-500 tracking-wider">Passphrase</span>
            <p class="font-mono font-bold text-lg select-all bg-yellow-100 px-3 py-2 rounded-xl border-2 border-black inline-block mt-1">
              {passphrase}
            </p>
          </div>
          
          <div>
            <span class="text-xs font-extrabold uppercase text-gray-500 tracking-wider">Vault Link</span>
            <div class="flex gap-2 mt-1">
              <input type="text" readonly value={secureLink} class="flex-1 font-mono text-xs p-2.5 border-2 border-black rounded-xl bg-gray-50 select-all" />
              <button class="copy-btn" on:click={copyToClipboard}>
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
          </div>
          
          <p class="text-[11px] text-red-500 font-bold leading-tight">
            ⚠️ IMPORTANT: We do not store your passphrase on the server. If you lose this link or key, your file is gone forever.
          </p>
        </div>

        <!-- QR Code Sync -->
        <div class="flex flex-col items-center justify-center rounded-2xl border-4 border-black bg-purple-100/50 p-5 shadow-[6px_6px_0px_0px_#000] gap-3">
          <p class="font-extrabold text-sm text-center">Scan to download securely on mobile:</p>
          <img src={`https://qrbuddy.app/render-qr?d=${encodeURIComponent(secureLink)}&s=sunset&size=256`} alt="Secure QR Code" class="w-48 h-48 border-4 border-black rounded-xl shadow-[3px_3px_0px_0px_#000]" />
        </div>

        <button class="text-sm font-extrabold text-gray-600 hover:text-black underline block text-center w-full mt-4" on:click={clearSession}>
          Upload another file
        </button>
      </div>
    {:else}
      <AnimatedTitle title="cryptkeep" subtitle="Drop a file here to encrypt it on-the-fly and save it on the server. Zero-knowledge local vault." />

      <!-- Drop zone -->
      <label
        for="file-input"
        class="drop"
        class:drop-over={dragOver}
        class:drop-busy={busy}
        on:dragover|preventDefault={() => (dragOver = true)}
        on:dragleave={() => (dragOver = false)}
        on:drop={onDrop}
      >
        <input
          id="file-input"
          type="file"
          class="sr-only"
          aria-label="Choose a file to encrypt"
          on:change={onPick}
        />
        {#if busy}
          <span class="drop-text">{busyLabel}</span>
        {:else}
          <span class="drop-text">Drop file to encrypt</span>
          <span class="drop-sub">Single file vault · client-side AES-256</span>
        {/if}
      </label>
    {/if}

    {#if error}
      <p class="rounded-xl bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 border-2 border-red-500">
        {error}
      </p>
    {/if}

  </div>

  <svelte:fragment slot="footer-buttons">
    <FooterComponent 
      on:showAbout={() => (showAbout = true)} 
      on:showOptions={() => (showOptions = true)} 
    />
  </svelte:fragment>
</PageLayout>

<!-- ===================================================================
     MODALS — shared Modal shell, gothic-brutalist content
     =================================================================== -->
<IntroModal open={showIntro} on:close={closeIntro} />
<AboutModal open={showAbout} on:close={() => (showAbout = false)} />
<OptionsModal
  open={showOptions}
  {wordCount}
  on:setWordCount={(e) => setWordCount(e.detail)}
  on:close={() => (showOptions = false)}
/>

<style>
  .mascot-slot {
    width: 168px;
    height: 168px;
  }

  .drop {
    width: 100%;
    min-height: 168px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.35rem;
    cursor: pointer;
    border-radius: 24px;
    border: 4px dashed rgba(147, 51, 234, 0.4);
    background: rgba(255, 255, 255, 0.45);
    transition:
      border-color 0.2s ease,
      background 0.2s ease,
      transform 0.15s ease;
  }
  .drop:hover {
    border-color: rgba(147, 51, 234, 0.7);
  }
  .drop-over {
    border-color: #9333ea;
    background: rgba(244, 114, 182, 0.12);
    transform: scale(1.01);
  }
  .drop-busy {
    border-style: solid;
    border-color: #c026d3;
    background-image: linear-gradient(
      135deg,
      rgba(192, 38, 211, 0.08) 25%,
      transparent 25%,
      transparent 50%,
      rgba(192, 38, 211, 0.08) 50%,
      rgba(192, 38, 211, 0.08) 75%,
      transparent 75%,
      transparent
    );
    background-size: 40px 40px;
    animation: progress-stripes 1.2s linear infinite;
  }

  @keyframes progress-stripes {
    from { background-position: 40px 0; }
    to { background-position: 0 0; }
  }
  .drop-text {
    font-size: 1.25rem;
    font-weight: 800;
    color: #2a2233;
  }
  .drop-sub {
    font-size: 0.85rem;
    color: #8b8194;
  }

  .dl-btn {
    width: 100%;
    border-radius: 16px;
    border: 4px solid #000;
    background: #a855f7;
    padding: 0.85rem 1.5rem;
    font-size: 1.15rem;
    font-weight: 900;
    color: #fff;
    text-shadow: 1px 1px 0px #000;
    box-shadow: 4px 4px 0px 0px #000;
    transition: transform 0.1s ease, box-shadow 0.1s ease;
  }
  .dl-btn:hover {
    transform: translate(-2px, -2px);
    box-shadow: 6px 6px 0px 0px #000;
  }
  .dl-btn:active {
    transform: translate(2px, 2px);
    box-shadow: 2px 2px 0px 0px #000;
  }

  .copy-btn {
    flex-shrink: 0;
    border-radius: 12px;
    border: 2px solid #000;
    background: #f43f5e;
    padding: 0.5rem 1.2rem;
    font-size: 0.85rem;
    font-weight: 800;
    color: #fff;
    box-shadow: 2px 2px 0px 0px #000;
    transition: transform 0.1s ease, box-shadow 0.1s ease;
  }
  .copy-btn:hover {
    transform: translate(-1px, -1px);
    box-shadow: 3px 3px 0px 0px #000;
  }
  .copy-btn:active {
    transform: translate(1px, 1px);
    box-shadow: 1px 1px 0px 0px #000;
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }
</style>

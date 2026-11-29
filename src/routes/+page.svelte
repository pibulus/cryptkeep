<script>
  import { notePwaMoment } from "$lib/components/PwaInstallCard.svelte";
  import { onMount } from "svelte";
  import QRCode from "qrcode";
  import { zipSync } from "fflate";
  import { Mascot } from "$lib/components/mascot";
  import PageLayout from "$lib/components/layout/PageLayout.svelte";
  import AnimatedTitle from "$lib/components/AnimatedTitle.svelte";
  import FooterComponent from "$lib/components/FooterComponent.svelte";
  import IntroModal from "$lib/components/IntroModal.svelte";
  import AboutModal from "$lib/components/AboutModal.svelte";
  import OptionsModal from "$lib/components/OptionsModal.svelte";
  import { encryptFile, decryptFile } from "$lib/services/encryptionService.js";
  import { theme } from "$lib";

  let mascot;
  let dragOver = false;
  let dragDepth = 0;
  let busy = false;
  let busyLabel = "Securing…";
  let error = "";

  // Upload success state
  let secureLink = "";
  let qrDataUrl = "";
  let passphrase = "";
  let fileId = "";
  let ttlDays = null;
  let isRetrieving = false;
  let copied = false;

  // ── Trust-building flow state ──
  const FLOW = {
    KEYGEN: "keygen",
    READING: "reading",
    ENCRYPTING: "encrypting",
    FINGERPRINT: "fingerprint",
    UPLOADING: "uploading",
    CEREMONY: "ceremony",
    DONE: "done",
  };

  const STEPS = [
    {
      key: FLOW.KEYGEN,
      label: "Forging a 256-bit key",
      detail: "PBKDF2-HMAC-SHA256 · 100,000 rounds",
    },
    { key: FLOW.READING, label: "Reading file", detail: "" },
    {
      key: FLOW.ENCRYPTING,
      label: "Locking with AES-256-GCM",
      detail: "Every byte scrambled, client-side",
    },
    {
      key: FLOW.FINGERPRINT,
      label: "Taking a fingerprint",
      detail: "SHA-256 hash of the locked data",
    },
    {
      key: FLOW.UPLOADING,
      label: "Laying it to rest in the vault",
      detail: "Only ciphertext ever touches the server",
    },
  ];

  let flowPhase = null;
  let fingerprint = "";
  let originalBytes = null;
  let keyConfirmed = false;
  let verifying = false;
  let verified = null;
  let fileName = "";
  let fileSizeFmt = "";
  let encryptedSizeFmt = "";
  let ciphertextPreview = "";
  let verifiedByteCount = 0;
  let verifiedTotalBytes = 0;

  function formatBytes(bytes) {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(i > 0 ? 1 : 0)} ${sizes[i]}`;
  }

  function bytesToHex(buffer) {
    return Array.from(buffer)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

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

  // ── ENCRYPTION FLOW ──

  async function handleUpload(file) {
    if (busy) return;
    error = "";
    busy = true;
    flowPhase = FLOW.KEYGEN;
    fileName = file.name;
    fileSizeFmt = formatBytes(file.size);
    fingerprint = "";
    originalBytes = null;
    keyConfirmed = false;
    verified = null;
    mascot?.startThinking();

    try {
      // 1. Read original file bytes (cached for later verification)
      flowPhase = FLOW.READING;
      const buf = await file.arrayBuffer();
      originalBytes = new Uint8Array(buf);

      // 2. Encrypt client-side using Web Crypto
      flowPhase = FLOW.ENCRYPTING;
      const { encryptedBlob, passphrase: key } = await encryptFile(
        file,
        wordCount,
      );
      passphrase = key;

      // 3. Compute SHA-256 fingerprint + capture ciphertext preview
      flowPhase = FLOW.FINGERPRINT;
      const encBuf = await encryptedBlob.arrayBuffer();
      const hashBuffer = await crypto.subtle.digest("SHA-256", encBuf);
      fingerprint = bytesToHex(new Uint8Array(hashBuffer));
      encryptedSizeFmt = formatBytes(encBuf.byteLength);
      ciphertextPreview = bytesToHex(new Uint8Array(encBuf.slice(0, 8)));

      // 4. Upload encrypted blob — raw body, streamed to disk server-side
      flowPhase = FLOW.UPLOADING;
      const response = await fetch("/api/files", {
        method: "POST",
        headers: { "content-type": "application/octet-stream" },
        body: encryptedBlob,
      });

      if (!response.ok) {
        const text = await response.text();
        let msg = `Upload failed (${response.status})`;
        try {
          const parsed = JSON.parse(text);
          if (parsed.message) msg = parsed.message;
        } catch {}
        throw new Error(msg);
      }

      const data = await response.json();
      fileId = data.id;
      ttlDays = data.ttlDays || null;

      // Build link with key in hash (never sent to server!)
      secureLink = `${window.location.origin}/#id=${fileId}&key=${passphrase}`;
      // QR is drawn ON THIS DEVICE — the link holds the key, so it can
      // never ride an <img src> to any server, ours included.
      qrDataUrl = "";
      QRCode.toDataURL(secureLink, { width: 256, margin: 1 })
        .then((url) => (qrDataUrl = url))
        .catch(() => (qrDataUrl = ""));
      copied = false;

      // Move to ceremony — user must acknowledge key before seeing link
      flowPhase = FLOW.CEREMONY;
      notePwaMoment(); // a finished lock earns the install suggestion
      mascot?.react(10);
    } catch (e) {
      error = e.message;
      flowPhase = null;
    }

    busy = false;
    mascot?.stopThinking();
  }

  function confirmKey() {
    keyConfirmed = true;
    flowPhase = FLOW.DONE;
  }

  // ── VERIFICATION ──

  async function verifyDecryption() {
    if (verifying || !originalBytes) return;
    verifying = true;
    verified = null;
    error = "";

    try {
      // Fetch the stored encrypted blob
      const response = await fetch(`/api/files?id=${fileId}`);
      if (!response.ok) {
        throw new Error("Failed to fetch encrypted file for verification");
      }

      const arrayBuffer = await response.arrayBuffer();

      // Decrypt in-browser
      const { fileBlob } = await decryptFile(arrayBuffer, passphrase);

      // Compare byte-for-byte with the original
      const decryptedBuf = new Uint8Array(await fileBlob.arrayBuffer());
      verifiedTotalBytes = originalBytes.length;

      if (decryptedBuf.length !== originalBytes.length) {
        verified = false;
        verifiedByteCount = 0;
      } else {
        let matches = 0;
        for (let i = 0; i < originalBytes.length; i++) {
          if (decryptedBuf[i] === originalBytes[i]) matches++;
        }
        verifiedByteCount = matches;
        verified = matches === originalBytes.length;
      }

      mascot?.react(verified ? 8 : 3);
    } catch (e) {
      verified = false;
      error = e.message;
    }

    verifying = false;
  }

  // ── COPY KEY ──

  function downloadKeyFile() {
    const lines = [
      "cryptkeep — key file",
      "====================",
      "",
      `file        ${fileName} (${fileSizeFmt})`,
      `locked      ${new Date().toISOString().slice(0, 10)}`,
      ttlDays ? `expires     in ${ttlDays} days (auto-deletes)` : "",
      "",
      `vault link  ${secureLink}`,
      `passphrase  ${passphrase}`,
      "",
      "fingerprint (SHA-256 of the ciphertext)",
      fingerprint,
      "",
      "The key lives only in this file and wherever else you put it. The",
      "server holds random bytes. Anyone with this link can open the file —",
      "store it like a key, because it is one.",
      "",
    ].filter((l) => l !== null);
    const blob = new Blob([lines.join("\n")], {
      type: "text/plain;charset=utf-8",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `cryptkeep-key-${fileId.slice(0, 8)}.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
    mascot?.react(6);
  }

  function copyKey() {
    navigator.clipboard.writeText(passphrase);
    copied = true;
    setTimeout(() => (copied = false), 2000);
  }

  // ── DOWNLOAD (retrieval flow) ──

  async function handleDownload() {
    if (busy) return;
    error = "";
    busy = true;
    busyLabel = "Downloading…";
    mascot?.startThinking();

    try {
      const response = await fetch(`/api/files?id=${fileId}`);
      if (!response.ok) {
        const text = await response.text();
        let msg = `Download failed (${response.status})`;
        try {
          const parsed = JSON.parse(text);
          if (parsed.message) msg = parsed.message;
        } catch {}
        throw new Error(msg);
      }

      const arrayBuffer = await response.arrayBuffer();
      busyLabel = "Decrypting…";
      const { fileBlob, name } = await decryptFile(arrayBuffer, passphrase);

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

  // Many files → one zip → one key. Zipped BEFORE encryption (the
  // dr_shrink entries pattern), so compression also shrinks the ciphertext.
  async function bundleFiles(fileList) {
    const files = [...fileList];
    if (files.length === 1) return files[0];

    busy = true;
    busyLabel = `Zipping ${files.length} files…`;
    mascot?.startThinking();
    try {
      const entries = {};
      let i = 0;
      for (const f of files) {
        const bytes = new Uint8Array(await f.arrayBuffer());
        // avoid name collisions in the zip
        entries[f.name in entries ? `${i}_${f.name}` : f.name] = bytes;
        i++;
      }
      const zipped = zipSync(entries, { level: 6 });
      return new File([zipped], `cryptkeep-${files.length}-files.zip`, {
        type: "application/zip",
      });
    } finally {
      busy = false;
      busyLabel = "Securing…";
      mascot?.stopThinking();
    }
  }

  async function intake(fileList) {
    if (!fileList?.length || busy) return;
    try {
      const file = await bundleFiles(fileList);
      await handleUpload(file);
    } catch (e) {
      error = e.message;
      busy = false;
    }
  }

  function canDropFiles(e) {
    return (
      !isRetrieving &&
      !flowPhase &&
      !busy &&
      Boolean(e?.dataTransfer?.types?.includes("Files"))
    );
  }

  function onWindowDragEnter(e) {
    if (!canDropFiles(e)) return;
    e.preventDefault();
    dragDepth += 1;
    dragOver = true;
  }

  function onWindowDragOver(e) {
    if (!canDropFiles(e)) return;
    e.preventDefault();
    dragOver = true;
  }

  function onWindowDragLeave() {
    if (isRetrieving || flowPhase || busy) return;
    if (dragDepth > 0) dragDepth -= 1;
    if (dragDepth === 0) dragOver = false;
  }

  function onWindowDrop(e) {
    if (isRetrieving || flowPhase || busy) return;
    e.preventDefault();
    dragDepth = 0;
    dragOver = false;
    intake(e.dataTransfer?.files);
  }

  function onPick(e) {
    intake(e.target.files);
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
    qrDataUrl = "";
    passphrase = "";
    fileId = "";
    isRetrieving = false;
    flowPhase = null;
    fingerprint = "";
    originalBytes = null;
    keyConfirmed = false;
    verified = null;
  }

  $: stepIndex = flowPhase ? STEPS.findIndex((s) => s.key === flowPhase) : -1;

  // Lock body scroll when modals are visible
  $: if (typeof document !== "undefined") {
    if (showIntro || showAbout || showOptions) {
      document.body.classList.add("modal-open");
    } else {
      document.body.classList.remove("modal-open");
    }
  }

  // Modal states
  let showIntro = false;
  let showAbout = false;
  let showOptions = false;
  let wordCount = 4;
</script>

<svelte:head>
  <title>cryptkeep — encrypt anything, zero-knowledge</title>
</svelte:head>

<svelte:window
  on:dragenter={onWindowDragEnter}
  on:dragover={onWindowDragOver}
  on:dragleave={onWindowDragLeave}
  on:drop={onWindowDrop}
/>

<PageLayout appName="cryptkeep">
  <div class="flex w-full flex-col items-center">
    <!-- ── Mascot ── -->
    <div
      class="mascot-slot relative mb-4 h-44 w-44 sm:h-48 sm:w-48 md:mb-0 md:h-56 md:w-56 lg:h-64 lg:w-64"
      class:is-drop-target={dragOver}
    >
      {#if dragOver && !isRetrieving && !flowPhase}
        <span class="mascot-drop-ring" aria-hidden="true"></span>
      {/if}
      {#if isRetrieving}
        <Mascot
          bind:this={mascot}
          character="gravestone"
          eyes="warden"
          accessory="sombrero"
          theme={$theme}
          gradientFlow={false}
          {busy}
          ariaLabel="cryptkeep — decrypt file"
          on:activate={handleDownload}
        />
      {:else}
        <Mascot
          bind:this={mascot}
          character="gravestone"
          eyes="warden"
          accessory="none"
          theme={$theme}
          gradientFlow={false}
          {busy}
          ariaLabel="cryptkeep — choose file"
          on:activate={() => document.getElementById("file-input")?.click()}
        />
      {/if}
    </div>

    <!-- ================================================================
         RETRIEVAL VIEW
         ================================================================ -->
    {#if isRetrieving}
      <AnimatedTitle
        title="cryptkeep"
        subtitle="An encrypted file waits. Click below to unlock and download it."
      />

      <div class="retrieval-card">
        <div class="retrieval-icon" aria-hidden="true">🔓</div>
        <p class="retrieval-hint">
          The key is in the link. Decryption happens here, in your browser.
          Nothing leaves.
        </p>
        <button class="dl-btn" disabled={busy} on:click={handleDownload}>
          {#if busy}{busyLabel}{:else}Decrypt & Download{/if}
        </button>
      </div>

      <button class="reset-btn mt-5" on:click={clearSession}>
        Lock another file instead
      </button>

      <!-- ================================================================
         DONE — Full result view with trust features
         ================================================================ -->
    {:else if flowPhase === FLOW.DONE}
      <AnimatedTitle
        title="secured!"
        subtitle="Your file is locked and stored. The key lives only in the link below — lose it and it's gone forever."
      />

      <div class="receipt-card">
        <div class="receipt-header">your receipt</div>

        <div class="receipt-grid">
          <div class="receipt-cell">
            <span class="receipt-label">Algorithm</span>
            <span class="receipt-value">AES-256-GCM</span>
          </div>
          <div class="receipt-cell">
            <span class="receipt-label">Key Derivation</span>
            <span class="receipt-value">PBKDF2 · 100k rounds</span>
          </div>
          <div class="receipt-cell">
            <span class="receipt-label">Original ({fileSizeFmt})</span>
            <span class="receipt-value">{fileName}</span>
          </div>
          <div class="receipt-cell">
            <span class="receipt-label">Encrypted ({encryptedSizeFmt})</span>
            <span class="receipt-value">Locked on disk</span>
          </div>
        </div>

        <div class="ciphertext-badge">
          <span class="receipt-label">What the server stored</span>
          <code class="ciphertext-hex">{ciphertextPreview}…</code>
          <p class="ciphertext-note">
            Random bytes. Mathematically useless without the key. Even the
            server operator can't read your file.
          </p>
        </div>

        <div class="fingerprint-box">
          <span class="receipt-label">Ciphertext Fingerprint (SHA-256)</span>
          <p class="fingerprint-hex">{fingerprint}</p>
          <p class="fingerprint-note">
            The lock's fingerprint. Screenshot this. Only your key reverses it.
          </p>
        </div>

        <div class="mt-4">
          <span class="receipt-label">Your Passphrase</span>
          <div class="passphrase-display">
            <span
              class="font-mono font-bold text-base select-all flex-1 break-all"
              >{passphrase}</span
            >
            <button class="copy-key-btn" on:click={copyKey}>
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>
        </div>

        <div class="mt-4">
          <label for="vault-link-input" class="receipt-label">Vault Link</label>
          <div class="flex gap-2 mt-1">
            <input id="vault-link-input" type="text" readonly value={secureLink} class="link-input" />
            <button class="copy-btn" on:click={copyToClipboard}>
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>
        </div>

        <div class="keyfile-row">
          <button class="keyfile-btn" on:click={downloadKeyFile}>
            Download key file
          </button>
          <span class="keyfile-hint"
            >link + passphrase + fingerprint, as a file</span
          >
        </div>

        <p class="warning-text">
          The passphrase is never stored on the server. Lose the link or key,
          and your file stays in the ground.{ttlDays
            ? ` Auto-deletes in ${ttlDays} days.`
            : ""}
        </p>

        <div class="qr-section">
          <p class="qr-label">Scan to download on mobile</p>
          <img
            src={qrDataUrl}
            alt="QR code linking to your encrypted file"
            class="qr-img"
            loading="lazy"
          />
          {#if qrDataUrl}
            <a
              class="qr-save"
              href={qrDataUrl}
              download={`cryptkeep-qr-${fileId.slice(0, 8)}.png`}
            >
              Save QR
            </a>
          {/if}
        </div>

        <div class="verify-section">
          {#if verified === null}
            <button
              class="verify-btn"
              disabled={verifying}
              on:click={verifyDecryption}
            >
              {#if verifying}
                <span class="spinner mr-2"></span>
                Testing…
              {:else}
                Don't trust it? Prove it to yourself.
              {/if}
            </button>
            <p class="verify-hint">
              Fetches the blob back and decrypts it locally. Nothing exposed to
              the server.
            </p>
          {:else if verified}
            <div class="verify-pass" role="status" aria-live="polite">
              <span aria-hidden="true">✓</span> Verified — {verifiedByteCount.toLocaleString()} of {verifiedTotalBytes.toLocaleString()}
              bytes matched perfectly
            </div>
          {:else}
            <div class="verify-fail" role="alert" aria-live="polite">
              <span aria-hidden="true">✗</span> Verification failed — the decrypted data didn't match. The
              passphrase may have changed or the file was corrupted.
            </div>
          {/if}
        </div>

        <div class="source-badge">
          <span>Open source.</span>
          <a
            href="https://github.com/pibulus/cryptkeep"
            target="_blank"
            rel="noopener noreferrer"
            class="source-link"
          >
            Read the code yourself →
          </a>
        </div>
      </div>

      <button class="reset-btn mt-5" on:click={clearSession}>
        Lock another file
      </button>

      <!-- ================================================================
         KEY CEREMONY — Passphrase reveal with forced confirmation
         ================================================================ -->
    {:else if flowPhase === FLOW.CEREMONY}
      <AnimatedTitle
        title="your key is ready"
        subtitle="This passphrase unlocks the file. Nothing else can. If you lose it, it's interred."
      />

      <div class="ceremony-card">
        <div class="ceremony-icon">R.I.P.</div>
        <h2 class="ceremony-title">
          The grave is dug. Only this key opens it.
        </h2>

        <div class="ceremony-passphrase">
          <span class="font-mono font-black text-xl tracking-tight select-all"
            >{passphrase}</span
          >
        </div>

        <p class="ceremony-warning">
          This <strong>is</strong> the only copy. Nothing stored on the server. Nothing
          recoverable. Lose it and your file stays in the ground.
        </p>

        <button class="ceremony-copy-btn" on:click={copyKey}>
          {#if copied}
            <span aria-hidden="true">✓</span> Copied
          {:else}
            <span aria-hidden="true">📋</span> Copy to Clipboard
          {/if}
        </button>

        <button
          class="ceremony-confirm-btn"
          disabled={!copied}
          on:click={confirmKey}
        >
          {#if copied}
            <span aria-hidden="true">✅</span> Got it. Show the link.
          {:else}
            Copy the key above first
          {/if}
        </button>
      </div>

      <!-- ================================================================
         PROGRESS CARD — Step-by-step encryption progress
         ================================================================ -->
    {:else if flowPhase}
      <AnimatedTitle title="securing…" subtitle="{fileName} · {fileSizeFmt}" />

      <div class="progress-card" role="status" aria-live="polite">
        <div class="progress-header"><span aria-hidden="true">⚰️</span> locking up {fileName}</div>

        <div class="steps-list">
          {#each STEPS as step, i}
            {@const done = i < stepIndex}
            {@const active = i === stepIndex}
            {@const pending = i > stepIndex}
            <div
              class="step-row"
              class:step-done={done}
              class:step-active={active}
              class:step-pending={pending}
              style="--step-delay: {i * 0.08}s"
            >
              <span class="step-icon">
                {#if done}✓{:else if active}●{:else}○{/if}
              </span>
              <div class="step-text">
                <span class="step-label">{step.label}</span>
                {#if step.detail}
                  <span class="step-detail">{step.detail}</span>
                {/if}
                {#if active && step.key === FLOW.READING}
                  <span class="step-detail">{fileSizeFmt}</span>
                {/if}
              </div>
            </div>
          {/each}
        </div>

        {#if ciphertextPreview}
          <div class="fp-preview">
            <span class="fp-preview-label">The server receives only this</span>
            <code class="fp-preview-hex">{ciphertextPreview}…</code>
            <span class="fp-preview-note"
              >Random bytes. Useless without the key.</span
            >
          </div>
        {/if}
      </div>

      <!-- ================================================================
         DEFAULT — Soft Neo Toybrut Pill CTA + Window File Drop
         ================================================================ -->
    {:else}
      <AnimatedTitle
        title="cryptkeep"
        subtitle="Drop a file. It gets locked in your browser before it leaves. The key stays with you."
      />

      <input
        id="file-input"
        type="file"
        multiple
        class="sr-only"
        aria-label="Choose files to encrypt"
        on:change={onPick}
      />

      <div class="button-section flex w-full flex-col items-center pb-4 pt-2">
        <div
          class="button-container mx-auto flex w-full max-w-[500px] flex-col items-center"
        >
          <div
            class="record-button-shell relative mx-auto flex w-[90%] min-w-[280px] max-w-[420px] items-center justify-center sm:w-[85%]"
          >
            <button
              type="button"
              class="lock-cta-btn flex h-[64px] w-full items-center justify-center gap-2 rounded-full px-6 sm:px-8 font-bold text-[#1e1714]"
              class:is-dragging={dragOver}
              disabled={busy}
              aria-label={busy ? busyLabel : "Tap to lock a file"}
              on:click={() => document.getElementById("file-input")?.click()}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                class="h-5 w-5 shrink-0"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  fill-rule="evenodd"
                  d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z"
                  clip-rule="evenodd"
                />
              </svg>
              <span
                style="font-size: clamp(1rem, 0.5vw + 0.9rem, 1.25rem); letter-spacing: 0;"
              >
                {#if busy}
                  {busyLabel}
                {:else if dragOver}
                  Drop files to lock them
                {:else}
                  Tap to lock a file
                {/if}
              </span>
            </button>
          </div>
          <p
            class="sub-cta mt-3 text-center text-xs font-medium text-[#5b4a6b]/85 sm:text-sm"
          >
            AES-256 in your browser · or drop files anywhere
          </p>
        </div>
      </div>
    {/if}

    {#if error}
      <p
        class="mt-4 rounded-xl bg-[#fdf1f3] px-4 py-2 text-sm font-semibold text-[#9b2c43] border-2 border-[#c4607a]"
        role="alert"
        aria-live="polite"
      >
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

<IntroModal open={showIntro} on:close={closeIntro} />
<AboutModal open={showAbout} on:close={() => (showAbout = false)} />
<OptionsModal
  open={showOptions}
  {wordCount}
  on:setWordCount={(e) => setWordCount(e.detail)}
  on:close={() => (showOptions = false)}
/>

<style>
  /* HERO-SPEC.md ink-parity: engine art runs ~86% full-bleed vs the ghost's
	   ~68%; ~12%-of-slot padding inside the fixed family slot makes ink read
	   ghost-sized (~168px @lg vs ghost 174, measured live 2026-07-21). Fixed px
	   because %-padding resolves against the PARENT column width, not the slot. */
  .mascot-slot {
    padding: 21px;
    box-sizing: border-box;
  }
  @media (min-width: 640px) {
    .mascot-slot {
      padding: 23px;
    }
  }
  @media (min-width: 768px) {
    .mascot-slot {
      padding: 27px;
    }
  }
  @media (min-width: 1024px) {
    .mascot-slot {
      padding: 31px;
    }
  }
  /* Short desktop viewports: TalkType canonical mascot guards */
  @media (min-width: 768px) and (max-height: 820px) {
    .mascot-slot {
      width: 12rem;
      height: 12rem;
      padding: 23px;
    }
  }

  @media (min-width: 768px) and (max-height: 650px) {
    .mascot-slot {
      width: 9rem;
      height: 9rem;
      padding: 17px;
    }
  }

  .mascot-slot.is-drop-target {
    transform: scale(1.03);
    transition: transform 0.18s ease;
  }

  .mascot-drop-ring {
    position: absolute;
    inset: 4px;
    border-radius: 9999px;
    border: 3px dashed #7c3aed;
    background: rgba(124, 58, 237, 0.08);
    pointer-events: none;
    animation: drop-ring-pulse 1.2s ease-in-out infinite;
  }

  @keyframes drop-ring-pulse {
    0%,
    100% {
      transform: scale(1);
      opacity: 0.75;
    }
    50% {
      transform: scale(1.04);
      opacity: 1;
    }
  }

  /* ── Primary Lock CTA Pill (Soft Neo Toybrut) ── */
  .lock-cta-btn {
    border: 2px solid #1e1714;
    background-color: #fbbf24;
    box-shadow: 3px 3px 0px #1e1714;
    cursor: pointer;
    transition:
      transform 0.15s ease,
      box-shadow 0.15s ease,
      background-color 0.15s ease;
  }

  .lock-cta-btn:hover:not(:disabled) {
    transform: translateY(-2px);
    background-color: #fcd34d;
    box-shadow: 4px 4px 0px #1e1714;
  }

  .lock-cta-btn:active:not(:disabled) {
    transform: translateY(2px);
    background-color: #f59e0b;
    box-shadow: 1px 1px 0px #1e1714;
  }

  .lock-cta-btn.is-dragging {
    transform: translateY(-2px);
    background-color: #fcd34d;
    box-shadow:
      0 0 0 4px rgba(124, 58, 237, 0.28),
      4px 4px 0px #1e1714;
  }

  .lock-cta-btn:disabled {
    opacity: 0.75;
    cursor: not-allowed;
  }

  .lock-cta-btn:focus-visible {
    outline: 3px solid #7c3aed;
    outline-offset: 3px;
  }

  @media (prefers-reduced-motion: reduce) {
    .mascot-drop-ring {
      animation: none;
    }
    .lock-cta-btn {
      transition: none;
    }
  }

  .dl-btn {
    width: 100%;
    border-radius: 16px;
    border: 4px solid #1e1714;
    background: #7e22ce;
    padding: 0.85rem 1.5rem;
    font-size: 1.15rem;
    font-weight: 900;
    color: #fffef7;
    text-shadow: 1px 1px 0px #1e1714;
    box-shadow: 4px 4px 0px 0px #1e1714;
    transition:
      transform 0.1s ease,
      box-shadow 0.1s ease;
  }
  .dl-btn:hover {
    transform: translate(-2px, -2px);
    box-shadow: 6px 6px 0px 0px #000;
  }
  .dl-btn:active {
    transform: translate(2px, 2px);
    box-shadow: 2px 2px 0px 0px #000;
  }

  /* ── Progress Card ── */
  .progress-card {
    width: 100%;
    border-radius: 20px;
    border: 4px solid #000;
    background: #fff;
    box-shadow: 6px 6px 0px 0px #000;
    padding: 1.25rem;
    animation: card-in 0.35s ease-out;
  }
  .progress-header {
    font-size: 0.7rem;
    font-weight: 900;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: #7c3aed;
    margin-bottom: 0.75rem;
  }
  .steps-list {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .step-row {
    display: flex;
    align-items: flex-start;
    gap: 0.65rem;
    padding: 0.5rem 0.65rem;
    border-radius: 12px;
    transition: background 0.2s ease;
    opacity: 0;
    transform: translateX(-6px);
    animation: step-enter 0.35s ease-out forwards;
    animation-delay: var(--step-delay, 0s);
  }
  @keyframes step-enter {
    from {
      opacity: 0;
      transform: translateX(-6px);
    }
    to {
      opacity: 1;
      transform: translateX(0);
    }
  }
  .step-active {
    background: rgba(124, 58, 237, 0.06);
  }
  .step-icon {
    flex-shrink: 0;
    width: 1.4rem;
    text-align: center;
    font-weight: 900;
    font-size: 0.85rem;
    padding-top: 0.05rem;
  }
  .step-done .step-icon {
    color: #16a34a;
  }
  .step-active .step-icon {
    color: #7c3aed;
    animation: pulse-dot 0.8s ease-in-out infinite;
  }
  .step-pending .step-icon {
    color: #d1d5db;
  }
  @keyframes pulse-dot {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.35;
    }
  }
  .step-text {
    display: flex;
    flex-direction: column;
    gap: 0.1rem;
  }
  .step-label {
    font-size: 0.82rem;
    font-weight: 700;
    color: #1f2937;
  }
  .step-pending .step-label {
    color: #9ca3af;
  }
  .step-detail {
    font-size: 0.68rem;
    font-weight: 600;
    color: #6b7280;
  }
  .fp-preview {
    margin-top: 0.75rem;
    padding-top: 0.75rem;
    border-top: 2px dashed rgba(0, 0, 0, 0.1);
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    animation: fade-in 0.4s ease-out;
  }
  .fp-preview-label {
    font-size: 0.65rem;
    font-weight: 800;
    text-transform: uppercase;
    color: #6b7280;
  }
  .fp-preview-hex {
    font-family: "SF Mono", "Fira Code", monospace;
    font-size: 0.75rem;
    font-weight: 700;
    color: #1f2937;
    background: #f3f4f6;
    padding: 0.3rem 0.5rem;
    border-radius: 8px;
    word-break: break-all;
  }
  .fp-preview-note {
    font-size: 0.6rem;
    font-weight: 600;
    color: #6b7280;
    margin-top: 0.2rem;
  }

  /* ── Key Ceremony ── */
  .ceremony-card {
    width: 100%;
    border-radius: 20px;
    border: 4px solid #000;
    background: linear-gradient(135deg, #f3e8ff, #fdf4ff);
    box-shadow: 6px 6px 0px 0px #000;
    padding: 1.75rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.85rem;
    animation: card-in 0.4s ease-out;
  }
  .ceremony-icon {
    font-family: "Georgia", "Times New Roman", serif;
    font-size: 1.8rem;
    font-weight: 900;
    letter-spacing: 0.15em;
    color: #1f2937;
    background: #fff;
    border: 3px solid #000;
    border-radius: 12px;
    padding: 0.3rem 0.8rem;
    box-shadow: 2px 2px 0px 0px #000;
  }
  .ceremony-title {
    font-size: 1.2rem;
    font-weight: 900;
    color: #1f2937;
    text-align: center;
  }
  .ceremony-passphrase {
    width: 100%;
    background: #fff;
    border: 3px solid #000;
    border-radius: 14px;
    padding: 0.75rem 1rem;
    text-align: center;
    box-shadow: 3px 3px 0px 0px #000;
  }
  .ceremony-warning {
    font-size: 0.75rem;
    font-weight: 600;
    color: #9b2c43;
    text-align: center;
    line-height: 1.5;
    max-width: 28ch;
  }
  .ceremony-copy-btn {
    width: 100%;
    border-radius: 14px;
    border: 3px solid #000;
    background: #c084fc;
    padding: 0.7rem 1rem;
    font-size: 0.9rem;
    font-weight: 800;
    color: #1f2937;
    box-shadow: 3px 3px 0px 0px #000;
    transition:
      transform 0.1s ease,
      box-shadow 0.1s ease;
  }
  .ceremony-copy-btn:hover {
    transform: translate(-1px, -1px);
    box-shadow: 4px 4px 0px 0px #000;
  }
  .ceremony-copy-btn:active {
    transform: translate(1px, 1px);
    box-shadow: 2px 2px 0px 0px #000;
  }
  .ceremony-confirm-btn {
    width: 100%;
    border-radius: 14px;
    border: 3px solid #1e1714;
    background: #7e22ce;
    padding: 0.7rem 1rem;
    font-size: 0.85rem;
    font-weight: 800;
    color: #fffef7;
    text-shadow: 1px 1px 0px #1e1714;
    box-shadow: 3px 3px 0px 0px #1e1714;
    transition:
      transform 0.1s ease,
      box-shadow 0.1s ease,
      opacity 0.2s ease;
  }
  .ceremony-confirm-btn:hover:not(:disabled) {
    transform: translate(-1px, -1px);
    box-shadow: 4px 4px 0px 0px #000;
  }
  .ceremony-confirm-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
    background: #d1d5db;
    border-color: #9ca3af;
    color: #6b7280;
    text-shadow: none;
  }

  /* ── Security Receipt ── */
  .receipt-card {
    width: 100%;
    border-radius: 20px;
    border: 4px solid #000;
    background: #fff;
    box-shadow: 6px 6px 0px 0px #000;
    padding: 1.25rem;
    animation: card-in 0.4s ease-out;
  }
  .receipt-header {
    font-size: 0.7rem;
    font-weight: 900;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: #7c3aed;
    margin-bottom: 0.75rem;
  }
  .receipt-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.5rem;
    margin-bottom: 0.75rem;
  }
  .receipt-cell {
    background: #f9fafb;
    border: 2px solid #000;
    border-radius: 10px;
    padding: 0.45rem 0.6rem;
    display: flex;
    flex-direction: column;
    gap: 0.1rem;
  }
  .receipt-label {
    font-size: 0.6rem;
    font-weight: 800;
    text-transform: uppercase;
    color: #6b7280;
    letter-spacing: 0.05em;
  }
  .receipt-value {
    font-size: 0.75rem;
    font-weight: 700;
    color: #1f2937;
  }
  .fingerprint-box {
    background: #f3e8ff;
    border: 2px solid #000;
    border-radius: 12px;
    padding: 0.65rem;
  }
  .fingerprint-hex {
    font-family: "SF Mono", "Fira Code", monospace;
    font-size: 0.65rem;
    font-weight: 700;
    color: #1f2937;
    word-break: break-all;
    background: #fff;
    border: 1px solid rgba(0, 0, 0, 0.1);
    border-radius: 8px;
    padding: 0.4rem 0.5rem;
    margin-top: 0.25rem;
    user-select: all;
  }
  .fingerprint-note {
    font-size: 0.6rem;
    font-weight: 600;
    color: #6b7280;
    margin-top: 0.35rem;
    line-height: 1.4;
  }

  /* ── Ciphertext preview ── */
  .ciphertext-badge {
    background: #1f2937;
    border: 2px solid #000;
    border-radius: 12px;
    padding: 0.65rem;
    margin-bottom: 0.75rem;
  }
  .ciphertext-badge .receipt-label {
    color: #9ca3af;
  }
  .ciphertext-hex {
    font-family: "SF Mono", "Fira Code", monospace;
    font-size: 0.7rem;
    font-weight: 700;
    color: #34d399;
    background: #111827;
    border: 1px solid #374151;
    border-radius: 8px;
    padding: 0.4rem 0.5rem;
    display: block;
    margin-top: 0.25rem;
    word-break: break-all;
    user-select: all;
  }
  .ciphertext-note {
    font-size: 0.6rem;
    font-weight: 600;
    color: #6b7280;
    margin-top: 0.35rem;
    line-height: 1.4;
  }

  /* ── Open-source badge ── */
  .source-badge {
    margin-top: 0.75rem;
    padding-top: 0.75rem;
    border-top: 2px dashed rgba(0, 0, 0, 0.1);
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
    font-size: 0.7rem;
    font-weight: 700;
    color: #6b7280;
  }
  .source-link {
    color: #7c3aed;
    text-decoration: underline;
    font-weight: 800;
  }
  .source-link:hover {
    color: #a855f7;
  }
  .passphrase-display {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    background: #f3e8ff;
    border: 2px solid #000;
    border-radius: 10px;
    padding: 0.45rem 0.6rem;
    margin-top: 0.2rem;
  }
  .copy-key-btn {
    flex-shrink: 0;
    border-radius: 8px;
    border: 2px solid #000;
    background: #c084fc;
    padding: 0.3rem 0.7rem;
    font-size: 0.7rem;
    font-weight: 800;
    color: #1f2937;
    box-shadow: 2px 2px 0px 0px #000;
  }
  .copy-key-btn:hover {
    transform: translate(-1px, -1px);
    box-shadow: 3px 3px 0px 0px #000;
  }
  .link-input {
    flex: 1;
    font-family: "SF Mono", "Fira Code", monospace;
    font-size: 0.65rem;
    padding: 0.5rem 0.6rem;
    border: 2px solid #000;
    border-radius: 10px;
    background: #f9fafb;
    user-select: all;
  }
  .warning-text {
    font-size: 0.65rem;
    font-weight: 700;
    color: #9b2c43;
    margin-top: 0.6rem;
    line-height: 1.4;
  }

  /* ── QR Section ── */
  .qr-section {
    margin-top: 0.75rem;
    padding-top: 0.75rem;
    border-top: 2px dashed rgba(0, 0, 0, 0.1);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
  }
  .keyfile-row {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    margin-top: 1rem;
    flex-wrap: wrap;
  }

  .keyfile-btn {
    background: var(--ck-accent, #9333ea);
    border: none;
    border-radius: 999px;
    color: #ffffff;
    cursor: pointer;
    font-family: inherit;
    font-weight: 700;
    font-size: 0.85rem;
    min-height: 44px;
    padding: 0.5rem 1.15rem;
    transition: all 0.2s ease;
  }

  .keyfile-btn:hover {
    transform: translateY(-1px);
    filter: saturate(1.08) brightness(1.06);
  }

  .keyfile-btn:focus-visible {
    outline: 3px solid #1e1714;
    outline-offset: 2px;
  }

  .keyfile-hint {
    font-size: 0.75rem;
    color: rgba(70, 60, 90, 0.65);
  }

  .qr-save {
    display: inline-block;
    margin-top: 0.5rem;
    font-size: 0.78rem;
    font-weight: 700;
    color: rgba(70, 60, 90, 0.75);
    text-decoration: none;
    padding: 0.4rem 0.8rem;
    border-radius: 999px;
    transition: all 0.2s ease;
  }

  .qr-save:hover {
    background: rgba(147, 51, 234, 0.1);
    color: rgba(50, 40, 70, 0.95);
  }

  .qr-save:focus-visible {
    background: rgba(147, 51, 234, 0.1);
    color: rgba(50, 40, 70, 0.95);
    outline: 3px solid #7e22ce;
    outline-offset: 2px;
  }

  .qr-label {
    font-size: 0.7rem;
    font-weight: 800;
    color: #6b7280;
    text-align: center;
  }
  .qr-img {
    width: 140px;
    height: 140px;
    border: 3px solid #000;
    border-radius: 14px;
    box-shadow: 3px 3px 0px 0px #000;
  }

  /* ── Reset / "Lock another" button ── */
  .reset-btn {
    width: 100%;
    border-radius: 14px;
    border: 3px solid #000;
    background: #f3f4f6;
    padding: 0.6rem 1rem;
    font-size: 0.85rem;
    font-weight: 800;
    color: #4b5563;
    box-shadow: 3px 3px 0px 0px #000;
    transition:
      transform 0.1s ease,
      box-shadow 0.1s ease,
      background 0.15s ease;
  }
  .reset-btn:hover {
    transform: translate(-1px, -1px);
    box-shadow: 4px 4px 0px 0px #000;
    background: #e5e7eb;
    color: #1f2937;
  }
  .reset-btn:active {
    transform: translate(1px, 1px);
    box-shadow: 2px 2px 0px 0px #000;
  }

  /* ── Retrieval Card ── */
  .retrieval-card {
    width: 100%;
    border-radius: 20px;
    border: 4px solid #000;
    background: #fff;
    box-shadow: 6px 6px 0px 0px #000;
    padding: 1.5rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.75rem;
    animation: card-in 0.4s ease-out;
  }
  .retrieval-icon {
    font-size: 2rem;
    line-height: 1;
  }
  .retrieval-hint {
    font-size: 0.72rem;
    font-weight: 600;
    color: #6b7280;
    text-align: center;
    line-height: 1.5;
    max-width: 28ch;
  }

  .verify-section {
    margin-top: 0.75rem;
    padding-top: 0.75rem;
    border-top: 2px dashed rgba(0, 0, 0, 0.1);
  }
  .verify-btn {
    width: 100%;
    border-radius: 14px;
    border: 3px dashed #000;
    background: transparent;
    padding: 0.65rem 1rem;
    font-size: 0.8rem;
    font-weight: 800;
    color: #4b5563;
    display: flex;
    align-items: center;
    justify-content: center;
    transition:
      transform 0.1s ease,
      box-shadow 0.1s ease,
      background 0.15s ease,
      border-style 0.15s ease;
  }
  .verify-btn:hover:not(:disabled) {
    transform: translate(-1px, -1px);
    box-shadow: 4px 4px 0px 0px #000;
    background: #f3e8ff;
    border-style: solid;
    color: #1f2937;
  }
  .verify-btn:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
  .verify-hint {
    font-size: 0.6rem;
    font-weight: 600;
    color: #6b7280;
    text-align: center;
    margin-top: 0.35rem;
    line-height: 1.4;
  }
  .verify-pass {
    width: 100%;
    border-radius: 12px;
    border: 3px solid #16a34a;
    background: #f0fdf4;
    padding: 0.65rem 1rem;
    font-size: 0.85rem;
    font-weight: 800;
    color: #15803d;
    text-align: center;
    animation: pop-in 0.35s ease-out;
  }
  .verify-fail {
    width: 100%;
    border-radius: 12px;
    border: 3px solid #b84a5e;
    background: #fdf1f3;
    padding: 0.65rem 1rem;
    font-size: 0.75rem;
    font-weight: 700;
    color: #9b2c43;
    text-align: center;
    line-height: 1.4;
  }
  .spinner {
    display: inline-block;
    width: 0.9rem;
    height: 0.9rem;
    border: 2px solid #d1d5db;
    border-top-color: #7c3aed;
    border-radius: 50%;
    animation: spin 0.6s linear infinite;
  }
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  /* ── Shared ── */
  .copy-btn {
    flex-shrink: 0;
    border-radius: 10px;
    border: 2px solid #1e1714;
    background: #9f3353;
    padding: 0.5rem 1.1rem;
    font-size: 0.8rem;
    font-weight: 800;
    color: #fffef7;
    box-shadow: 2px 2px 0px 0px #1e1714;
    transition:
      transform 0.1s ease,
      box-shadow 0.1s ease;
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
  @keyframes fade-in {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
  @keyframes pop-in {
    from {
      opacity: 0;
      transform: scale(0.95);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }

  /* ── Mobile ── */
  @media (max-width: 480px) {
    .receipt-grid {
      grid-template-columns: 1fr;
    }
    .fingerprint-hex {
      font-size: 0.58rem;
      padding: 0.3rem 0.4rem;
    }
    .ceremony-passphrase {
      padding: 0.55rem 0.75rem;
    }
    .ceremony-icon {
      font-size: 1.4rem;
      padding: 0.2rem 0.6rem;
    }
    .qr-img {
      width: 120px;
      height: 120px;
    }
    .ceremony-card,
    .receipt-card,
    .progress-card,
    .retrieval-card {
      padding: 1rem;
    }
  }
</style>

// UI-only port of openCollectorForm, formHint and capsOk from the RADAR workspace template.
function attachCollectorReview(app) {
  const template = document.createElement("template");
  template.innerHTML = `
  <div class="scrim collector-scrim" id="scrim" aria-hidden="true"></div>
  <form class="drawer collector-drawer" id="drawer" role="dialog" aria-modal="true" aria-hidden="true" aria-labelledby="drTitle" aria-describedby="drSub" inert>
    <div class="drawer-h">
      <div>
        <h2 id="drTitle"></h2>
        <p id="drSub">A collector is a scheduled job that keeps this issue fresh. Each one has its own cap.</p>
      </div>
      <button type="button" class="x" id="drClose" aria-label="Close">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"></path></svg>
      </button>
    </div>
    <div class="drawer-b" id="drBody">
      <div class="field">
        <label id="collector-type">Type</label>
        <div class="radios" role="group" aria-labelledby="collector-type">
          <button type="button" class="radio" data-rd="s" aria-pressed="true"><b>Schedule</b><span>Every N minutes or hours</span></button>
          <button type="button" class="radio" data-rd="t" aria-pressed="false"><b>Trigger</b><span>When a signal fires, like a BMKG rain warning</span></button>
          <button type="button" class="radio" data-rd="b" aria-pressed="false"><b>Backfill</b><span>One pass over a past window</span></button>
        </div>
      </div>
      <div class="field">
        <label for="collector-scope">What it collects</label>
        <select class="input" id="collector-scope">
          <option>All issue keywords and accounts</option>
          <option>Keywords only</option>
          <option>Accounts only</option>
        </select>
      </div>
      <div class="field">
        <label id="collector-sources">Sources</label>
        <div class="srcpick" role="group" aria-labelledby="collector-sources">
          <button type="button" data-pk="tiktok" aria-label="TikTok" aria-pressed="false">
            <svg class="ico" viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"></path></svg>TikTok
          </button>
          <button type="button" data-pk="x" aria-label="X" aria-pressed="false">
            <svg class="ico" viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"></path></svg>
          </button>
          <button type="button" data-pk="facebook" aria-label="Facebook" aria-pressed="false">
            <svg class="ico" viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"></path></svg>Facebook
          </button>
          <button type="button" data-pk="threads" aria-label="Threads" aria-pressed="false">
            <svg class="ico" viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221z"></path></svg>Threads
          </button>
          <button type="button" data-pk="instagram" aria-label="Instagram" aria-pressed="false">
            <svg class="ico" viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077"></path></svg>Instagram
          </button>
          <button type="button" data-pk="youtube" aria-label="YouTube" aria-pressed="false">
            <svg class="ico" viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"></path></svg>YouTube
          </button>
          <button type="button" data-pk="linkedin" aria-label="LinkedIn" aria-pressed="false">
            <svg class="ico" viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M3 1h18a2 2 0 0 1 2 2v18a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2zM4.9 6.5a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0zM5 9.5h3V19H5zM10 9.5h2.9v1.3c.5-.9 1.6-1.6 3.1-1.6 2.6 0 3.5 1.6 3.5 4.2V19h-3v-5c0-1.3-.4-2.1-1.6-2.1-1.3 0-1.9.9-1.9 2.2V19H10z"></path></svg>LinkedIn
          </button>
          <button type="button" data-pk="reddit" aria-label="Reddit" aria-pressed="false">
            <svg class="ico" viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M12 0C5.373 0 0 5.373 0 12c0 3.314 1.343 6.314 3.515 8.485l-2.286 2.286C.775 23.225 1.097 24 1.738 24H12c6.627 0 12-5.373 12-12S18.627 0 12 0Zm4.388 3.199c1.104 0 1.999.895 1.999 1.999 0 1.105-.895 2-1.999 2-.946 0-1.739-.657-1.947-1.539v.002c-1.147.162-2.032 1.15-2.032 2.341v.007c1.776.067 3.4.567 4.686 1.363.473-.363 1.064-.58 1.707-.58 1.547 0 2.802 1.254 2.802 2.802 0 1.117-.655 2.081-1.601 2.531-.088 3.256-3.637 5.876-7.997 5.876-4.361 0-7.905-2.617-7.998-5.87-.954-.447-1.614-1.415-1.614-2.538 0-1.548 1.255-2.802 2.803-2.802.645 0 1.239.218 1.712.585 1.275-.79 2.881-1.291 4.64-1.365v-.01c0-1.663 1.263-3.034 2.88-3.207.188-.911.993-1.595 1.959-1.595Zm-8.085 8.376c-.784 0-1.459.78-1.506 1.797-.047 1.016.64 1.429 1.426 1.429.786 0 1.371-.369 1.418-1.385.047-1.017-.553-1.841-1.338-1.841Zm7.406 0c-.786 0-1.385.824-1.338 1.841.047 1.017.634 1.385 1.418 1.385.785 0 1.473-.413 1.426-1.429-.046-1.017-.721-1.797-1.506-1.797Zm-3.703 4.013c-.974 0-1.907.048-2.77.135-.147.015-.241.168-.183.305.483 1.154 1.622 1.964 2.953 1.964 1.33 0 2.47-.81 2.953-1.964.057-.137-.037-.29-.184-.305-.863-.087-1.795-.135-2.769-.135Z"></path></svg>Reddit
          </button>
          <button type="button" data-pk="kaskus" aria-label="Kaskus" aria-pressed="false">
            <svg class="ico" viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M3 1h18a2 2 0 0 1 2 2v18a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2zM7 5h3v5.6L14.6 5h3.6l-5.3 6.5L18.6 19h-3.7l-4.1-5.7-.8 1V19H7z"></path></svg>Kaskus
          </button>
          <button type="button" data-pk="google" aria-label="News &amp; articles" aria-pressed="false">
            <svg class="ico" viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M3 5a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v13a1 1 0 0 0 2 0V8h1.5a.5.5 0 0 1 .5.5V18a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM6 7v4h5V7zM13 7v1.5h2V7zM13 9.5V11h2V9.5zM6 13v1.5h9V13zM6 16v1.5h9V16z"></path></svg>News &amp; articles
          </button>
        </div>
      </div>
      <div class="f2">
        <div class="field">
          <label for="fEvery">Every</label>
          <select class="input" id="fEvery">
            <option>15 minutes</option>
            <option selected>30 minutes</option>
            <option>1 hour</option>
          </select>
        </div>
        <div class="field">
          <label for="collector-until">Run until</label>
          <select class="input" id="collector-until">
            <option>Issue is closed</option>
            <option>For 24 hours</option>
            <option>For 7 days</option>
          </select>
        </div>
      </div>
      <div class="f2">
        <div class="field">
          <label for="collector-batch-cap">Cap per batch</label>
          <div class="money"><span>Rp</span><input id="collector-batch-cap" aria-label="Cap per batch" inputmode="numeric" value="3,000"></div>
        </div>
        <div class="field">
          <label for="collector-month-cap">Monthly cap</label>
          <div class="money"><span>Rp</span><input id="collector-month-cap" aria-label="Monthly cap" inputmode="numeric" value="500,000"></div>
        </div>
      </div>
      <p class="hint" id="fHint" aria-live="polite"></p>
    </div>
    <div class="drawer-f" id="drFoot">
      <button type="button" class="btn" id="collector-cancel">Cancel</button>
      <button type="submit" class="btn btn-primary" id="collector-submit">Add collector</button>
    </div>
    <div class="toast" id="collector-validation" role="status"></div>
  </form>
  <div class="toast collector-status" id="toast" role="status"></div>
  `;
  const [scrim, drawer, pageStatus] = template.content.children;
  document.body.append(template.content);
  const closeButton = drawer.querySelector("#drClose");
  const submitButton = drawer.querySelector("#collector-submit");
  const hint = drawer.querySelector("#fHint");
  const formStatus = drawer.querySelector("#collector-validation");
  const addCollector = app.querySelector("#addCol");
  const collectNow = app.querySelector("#runNow");
  const issueName = app.querySelector(".ihead h2").textContent;
  const selectedIssue = app.querySelectorAll('#issueList [aria-current="true"] .icons svg[aria-label]');
  const issueSources = new Set([...selectedIssue].map(icon => icon.getAttribute("aria-label")));
  const sourceButtons = [...drawer.querySelectorAll("[data-pk]")];
  const typeButtons = [...drawer.querySelectorAll("[data-rd]")];
  const every = drawer.querySelector("#fEvery");
  const batchCap = drawer.querySelector("#collector-batch-cap");
  const monthlyCap = drawer.querySelector("#collector-month-cap");
  const runsPerMonth = { "15 minutes": 2880, "30 minutes": 1440, "1 hour": 720 };
  const perSource = 544;
  let toastTimer;
  let activeStatus;
  let openedAt;

  const selected = button => button.getAttribute("aria-pressed") === "true";
  const sourceCount = () => sourceButtons.filter(selected).length;
  const sourceLabel = count => count + (count === 1 ? " source" : " sources");

  function capValue(input) {
    if (input.value.trim().startsWith("-")) return 0;
    const digits = input.value.replace(/[^\d.,]/g, "").replace(/[.,]\d{1,2}$/, "").replace(/[.,]/g, "");
    const amount = Number.parseInt(digits, 10);
    return Number.isFinite(amount) ? Math.min(amount, 10_000_000_000) : 0;
  }

  function rupiah(amount, short = false) {
    if (short && amount >= 999950) return "Rp " + (amount / 1e6).toFixed(2).replace(/\.?0+$/, "") + "M";
    if (short && amount >= 10000) return "Rp " + (amount / 1e3).toFixed(1).replace(/\.0$/, "") + "k";
    return "Rp " + amount.toLocaleString("en-US");
  }

  function updateEstimate() {
    const count = sourceCount();
    if (!count) {
      hint.textContent = "Pick at least one source to see the cost.";
      return;
    }

    const perBatch = perSource * count;
    const aboveBatch = capValue(batchCap) < perBatch;
    const sources = sourceLabel(count);
    const price = rupiah(perBatch);
    const kind = typeButtons.find(selected).dataset.rd;
    const skipped = "That is above the batch cap, so it would be skipped.";

    if (kind === "b") {
      hint.textContent = `One backfill pass with ${sources} costs about ${price}. ${aboveBatch ? skipped : "It runs once and stops."}`;
      return;
    }
    if (kind === "t") {
      hint.textContent = `Each time the signal fires, ${sources} cost about ${price}. ${aboveBatch ? skipped : "Firings that would pass the monthly cap are skipped and logged."}`;
      return;
    }

    const month = perBatch * runsPerMonth[every.value];
    const limit = capValue(monthlyCap);
    let limits = "A batch that would pass either cap is skipped and logged.";
    if (aboveBatch) {
      limits = "That is above the batch cap, so every batch would be skipped. Raise the cap or pick fewer sources.";
    } else if (month > limit) {
      const days = Math.max(1, Math.floor(limit / month * 30));
      limits = `That is above the monthly cap, so RADAR stops it around day ${days} unless you raise the cap or slow the schedule.`;
    }
    hint.textContent = `At every ${every.value} with ${sources}, this costs about ${price} per batch and ${rupiah(month, true)} a month. ${limits}`;
  }

  function hideStatus() {
    clearTimeout(toastTimer);
    activeStatus?.classList.remove("show");
  }

  function notify(message, status = pageStatus) {
    hideStatus();
    activeStatus = status;
    status.replaceChildren(message);
    status.classList.add("show");
    toastTimer = setTimeout(hideStatus, 2600);
  }

  function openDrawer() {
    hideStatus();
    drawer.reset();
    drawer.querySelector("#drTitle").textContent = "Add a collector to " + issueName;
    [batchCap, monthlyCap].forEach(input => input.removeAttribute("aria-invalid"));
    typeButtons.forEach(button => button.setAttribute("aria-pressed", button.dataset.rd === "s"));
    sourceButtons.forEach(button => button.setAttribute("aria-pressed", issueSources.has(button.getAttribute("aria-label"))));
    updateEstimate();
    drawer.querySelector("#drBody").scrollTop = 0;
    openedAt = performance.now();
    drawer.inert = false;
    drawer.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    scrim.classList.add("open");
    app.inert = true;
    closeButton.focus({ preventScroll: true });
  }

  function closeDrawer() {
    hideStatus();
    drawer.inert = true;
    app.inert = false;
    addCollector.focus({ preventScroll: true });
    drawer.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    scrim.classList.remove("open");
  }

  function invalidCap(input, message) {
    input.setAttribute("aria-invalid", "true");
    input.focus();
    notify(message, formStatus);
  }

  addCollector.addEventListener("click", event => {
    if (event.detail < 2) openDrawer();
  });
  collectNow.addEventListener("click", event => {
    if (event.detail < 2) {
      notify("Sample preview. No collection was queued. In RADAR, the dashboard updates when every source returns.");
    }
  });
  closeButton.addEventListener("click", closeDrawer);
  drawer.querySelector("#collector-cancel").addEventListener("click", closeDrawer);
  scrim.addEventListener("click", event => {
    if (event.detail < 2 || performance.now() - openedAt >= 600) closeDrawer();
  });

  drawer.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeDrawer();
    } else if (event.key === "Tab" && event.shiftKey && event.target === closeButton) {
      event.preventDefault();
      submitButton.focus();
    } else if (event.key === "Tab" && !event.shiftKey && event.target === submitButton) {
      event.preventDefault();
      closeButton.focus();
    }
  });
  drawer.addEventListener("click", event => {
    const source = event.target.closest("[data-pk]");
    const kind = event.target.closest("[data-rd]");
    if (source) source.setAttribute("aria-pressed", !selected(source));
    else if (kind) typeButtons.forEach(button => button.setAttribute("aria-pressed", button === kind));
    else return;
    updateEstimate();
  });
  drawer.addEventListener("input", event => {
    if (event.target === batchCap || event.target === monthlyCap) event.target.removeAttribute("aria-invalid");
    updateEstimate();
  });
  drawer.addEventListener("submit", event => {
    event.preventDefault();
    const count = sourceCount();
    if (!count) {
      notify("Pick at least one source.", formStatus);
      return;
    }
    [batchCap, monthlyCap].forEach(input => input.removeAttribute("aria-invalid"));
    const batch = capValue(batchCap);
    const minimum = Math.max(340, perSource * count);
    if (batch < minimum) {
      invalidCap(batchCap, `The batch cap must be at least ${rupiah(minimum)}, what one batch from ${sourceLabel(count)} costs.`);
      return;
    }
    if (capValue(monthlyCap) < batch) {
      invalidCap(monthlyCap, "The monthly cap must be at least the batch cap.");
      return;
    }
    closeDrawer();
    notify("Sample preview. Collector settings passed validation. No collector was added.");
  });
}

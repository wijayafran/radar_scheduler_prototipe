const WorkspaceSettings = (() => {
  function insertPanel(target, id, title, description, content, level = 2) {
    const panel = document.createElement("section");
    panel.id = id;
    panel.className = "card capability-panel";
    panel.setAttribute("aria-labelledby", id + "-title");
    // All panel strings are static copy. Captured values stay in the original cards.
    panel.innerHTML = `<div class="card-h"><h${level} id="${id}-title">${title}</h${level}>
      <span class="sub">Sample Mode</span></div>
      <div class="card-b"><p class="hint">${description}</p>${content}</div>`;
    target.before(panel);
  }

  function showAlert(target) {
    insertPanel(target, "alert-config-preview", "Alert & Notification", "Alert changes, simulations and delivery are unavailable in Sample Mode.", `
      <div class="capability-fields">
        <div><h4>Negative sentiment alerts</h4><p class="hint">Threshold and time window unavailable</p></div>
        <div><h4>Positive sentiment notifications</h4><p class="hint">Threshold and time window unavailable</p></div>
        <div><h4>Notification channels</h4><p class="hint">Channel configuration unavailable</p></div>
      </div>
      <div class="actions">
        <button class="btn btn-primary" type="button" disabled>Save alert settings</button>
        <button class="btn" type="button" disabled>Run simulation</button>
      </div>
      <div><h4>Notification history</h4><p class="hint">Delivery history is unavailable in this capture.</p></div>
    `, 3);
  }

  const settings = document.querySelector("#v-settings");
  const news = document.querySelector("#v-news-settings");
  const users = document.querySelector("#v-users");
  const profile = document.querySelector("#v-profile");
  if (settings || users || profile) {
    document.body.classList.add("workspace-settings");
    document.querySelector("#dataMode").hidden = true;
    const styles = document.createElement("link");
    styles.rel = "stylesheet";
    styles.href = "./css/workspace-settings.css";
    document.head.append(styles);
  }

  if (news && new URLSearchParams(location.search).get("currency") === "usd") {
    for (const value of news.querySelectorAll("[data-news-usd]")) value.textContent = value.dataset.newsUsd;
    const currencies = document.querySelector(".news-currency");
    currencies.firstElementChild.removeAttribute("aria-current");
    currencies.lastElementChild.setAttribute("aria-current", "true");
  }

  if (settings) {
    const movedNewsAnchors = ["#newsSync", "#newsCaps", "#syncInterval", "#syncNow", "#syncStatus", "#keepSel"];
    if (movedNewsAnchors.includes(location.hash)) {
      const currency = location.pathname.endsWith("/settings-usd.html") ? "?currency=usd" : "";
      location.replace("./news-settings.html" + currency + location.hash);
      return { showAlert };
    }
    const organisations = settings.querySelector("#entCard");
    const note = settings.querySelector(".set-note");
    note.classList.add("settings-sample");
    note.innerHTML = '<span class="pill p-cap">Sample Mode</span> Provider connectivity and configuration saves are unavailable.';
    const providers = [
      ["Instagram Graph API", "Instagram posts and account activity.", "Rate limits unavailable"],
      ["TikTok Research API", "Public videos and engagement data.", "Rate limits unavailable"],
      ["X (Twitter) Enterprise v2", "Posts, mentions and conversations.", "Rate limits unavailable"],
      ["YouTube &amp; News RSS", "Video and news sources.", "Sync status unavailable"],
    ];
    organisations.insertAdjacentHTML("beforebegin", `
      <div class="settings-providers" aria-label="Provider availability">
        ${providers.map(([name, description, metadata]) => `
          <section class="card settings-provider">
            <header>
              <h2>${name}</h2><span class="pill p-cap">Unavailable</span>
            </header>
            <p>${description}</p>
            <p class="settings-provider-meta">${metadata}</p>
          </section>`).join("")}
      </div>
      <section class="card settings-panel" id="workspace-config-preview" aria-labelledby="settings-config-title">
        <h2 id="settings-config-title">Sentiment NLP Model &amp; Alert Webhook Configuration</h2>
        <div class="settings-fields settings-config-fields">
          <label>Indonesian Sentiment Classification Model
            <select disabled><option>Unavailable</option></select>
          </label>
          <label>Slack / Microsoft Teams Crisis Webhook URL
            <input type="url" placeholder="Unavailable" disabled>
          </label>
        </div>
        <div class="settings-actions">
          <button class="btn btn-primary" type="button" disabled>Save Configuration</button>
        </div>
      </section>`);
  }

  if (users) {
    const table = users.querySelector(".ut");
    const roster = table.closest(".card");
    roster.classList.add("settings-account-roster");
    const invite = users.querySelector("#addUser");
    invite.textContent = "Tambah / Undang Akun";
    invite.type = "button";
    invite.disabled = true;
    roster.insertAdjacentHTML("beforebegin", `
      <section class="card settings-panel settings-user-summary" aria-labelledby="settings-users-title">
        <div>
          <h2 id="settings-users-title">Users Management (Admin Control)</h2>
          <p>Kelola hak akses anggota tim, pembagian Group divisi, serta penetapan Role akun.</p>
        </div>
      </section>`);
    roster.previousElementSibling.append(invite);
    roster.previousElementSibling.insertAdjacentHTML("beforebegin", `
      <p id="workspace-users-note" class="settings-sample">
        <span class="pill p-cap">Sample Mode</span> Group assignments, invitations and edits are unavailable.
      </p>`);

    const headers = ["Account", "Group", "Role", "Aktivitas Terakhir", "Status", "Aksi"];
    table.tHead.rows[0].replaceChildren(...headers.map(label => {
      const heading = document.createElement("th");
      heading.scope = "col";
      heading.textContent = label;
      return heading;
    }));
    for (const row of table.tBodies[0].rows) {
      row.classList.remove("click");
      for (const attribute of ["tabindex", "role", "aria-label"]) row.removeAttribute(attribute);
      const [account, role, status, addedBy, lastSeen] = row.cells;
      const metadata = document.createElement("div");
      metadata.className = "settings-account-meta";
      metadata.textContent = "Added by · " + addedBy.textContent.trim();
      account.append(metadata);

      const group = document.createElement("td");
      group.textContent = "Unavailable";
      const action = document.createElement("td");
      const edit = document.createElement("button");
      edit.type = "button";
      edit.disabled = true;
      edit.className = "btn btn-sm";
      edit.textContent = "Edit";
      action.append(edit);
      const cells = [account, group, role, lastSeen, status, action];
      cells.forEach((cell, index) => { cell.dataset.l = headers[index]; });
      row.replaceChildren(...cells);
    }
  }

  if (profile) {
    profile.closest(".main").querySelector("#vTitle").textContent = "Profile User";
    document.title = "Profile User · RADAR";
    const history = profile.querySelector("#pfBody");
    const [name, email, role] = [...history.querySelectorAll(".pf dd")].map(field => field.textContent.trim());
    const initials = document.querySelector(".avatar.me").textContent.trim();
    history.insertAdjacentHTML("beforebegin", `
      <p class="settings-sample"><span class="pill p-cap">Sample Mode</span> Profile changes are unavailable.</p>
      <section class="card settings-panel settings-profile-card" id="workspace-profile-preferences" aria-labelledby="settings-profile-title">
        <div class="settings-profile-identity">
          <span class="avatar" aria-hidden="true"></span>
          <div>
            <h2 id="settings-profile-title"></h2>
            <p class="settings-profile-email"></p>
            <p class="hint">Divisi / Group · Unavailable</p>
          </div>
          <span class="pill p-cap settings-profile-role"></span>
        </div>
        <div class="settings-fields settings-field-pair">
          <label>Nama Lengkap <input type="text" id="settings-profile-name" readonly></label>
          <label>Divisi / Group <input type="text" placeholder="Belum tersedia" disabled></label>
        </div>
        <div class="settings-preferences">
          <label class="settings-check">
            <input type="checkbox" disabled aria-describedby="settings-mfa-note">
            <span>Two-Factor Authentication <small id="settings-mfa-note">Managed by the sign-in provider</small></span>
          </label>
          <label class="settings-check">
            <input type="checkbox" disabled aria-describedby="settings-digest-note">
            <span>Kirim Ringkasan Sentimen Harian ke Email <small id="settings-digest-note">Preference unavailable</small></span>
          </label>
        </div>
        <div class="settings-actions">
          <button class="btn btn-primary" type="button" disabled>Simpan Perubahan Profil</button>
        </div>
      </section>`);
    const card = history.previousElementSibling;
    card.querySelector(".avatar").textContent = initials;
    card.querySelector("h2").textContent = name;
    card.querySelector(".settings-profile-email").textContent = email;
    card.querySelector(".settings-profile-role").textContent = role;
    card.querySelector("#settings-profile-name").value = name;
    card.querySelectorAll('input[type="checkbox"]').forEach(input => { input.indeterminate = true; });

    const details = document.createElement("details");
    details.className = "settings-profile-history";
    const summary = document.createElement("summary");
    summary.textContent = "Account and access history";
    history.before(details);
    details.append(summary, history);
  }

  return { showAlert };
})();

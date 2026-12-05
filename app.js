(function () {
  "use strict";

  const D = window.JX_DATA;
  const CART_KEY = "jx_hotel_procurement_list_v1";

  const state = {
    stageFilter: "all",
    supplierStage: "all",
    mallCat: "全部",
    ecoTab: "coop",
    cinemaPrice: 1980,
    cinemaName: "臻影 Y5-lite 基础套装",
    cinemaRooms: 15,
    cart: loadCart()
  };

  function loadCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
    } catch {}
  }

  // ==================== 工具函数 ====================
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  let toastTimer = null;
  function showToast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  async function copyText(text, successMsg) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      showToast(successMsg || "已复制到剪贴板");
      return true;
    } catch {
      showToast("请长按链接手动复制");
      return false;
    }
  }

  function iconSvg(name) {
    const map = {
      shield: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>`,
      target: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>`,
      bolt: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
      handshake: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`
    };
    return map[name] || map.shield;
  }

  // ==================== 灵动滑动胶囊 ====================
  function moveSlider(barEl, sliderEl, activeBtn) {
    if (!barEl || !sliderEl || !activeBtn) return;
    const barRect = barEl.getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();
    const offsetLeft = btnRect.left - barRect.left + barEl.scrollLeft;
    sliderEl.style.width = `${btnRect.width}px`;
    sliderEl.style.transform = `translate3d(${offsetLeft - 4}px, 0, 0)`;
  }

  function syncAllSliders() {
    moveSlider($("#stageTabs"), $("#stageSlider"), $("#stageTabs .tab-btn.active"));
    moveSlider($("#supplierTabs"), $("#supplierSlider"), $("#supplierTabs .tab-btn.active"));
    moveSlider($("#mallTabs"), $("#mallSlider"), $("#mallTabs .tab-btn.active"));
    moveSlider($("#ecoTabs"), $("#ecoSlider"), $("#ecoTabs .tab-btn.active"));
  }

  // ==================== 渲染首屏指标与保障 ====================
  function renderHeroMetrics() {
    $("#metricsGrid").innerHTML = D.metrics
      .map(
        (m, i) => `
      <div class="metric-card">
        <div class="metric-val" data-count="${m.value}" data-suffix="${m.suffix}" data-idx="${i}">0<span>${m.suffix}</span></div>
        <div class="metric-label">${m.label}</div>
        <div class="metric-sub">${m.desc}</div>
      </div>`
      )
      .join("");

    // 平滑计数动画
    $$(".metric-val").forEach((el) => {
      const target = Number(el.dataset.count);
      const suffix = el.dataset.suffix;
      const start = performance.now();
      const duration = target > 500 ? 1150 : 780;
      function tick(now) {
        const p = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - p, 4);
        const val = Math.max(1, Math.round(target * eased));
        el.innerHTML = `${val}<span>${suffix}</span>`;
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }

  function renderPillars() {
    $("#pillarsGrid").innerHTML = D.pillars
      .map(
        (p) => `
      <div class="pillar-card">
        <div class="pillar-icon">${iconSvg(p.icon)}</div>
        <div>
          <h3>${p.title}</h3>
          <p>${p.desc}</p>
        </div>
      </div>`
      )
      .join("");
  }

  // ==================== 渲染按阶段找供应商 ====================
  function renderStages() {
    const list =
      state.stageFilter === "all"
        ? D.stages
        : D.stages.filter((s) => s.id === state.stageFilter);

    $("#stagesContainer").innerHTML = list
      .map(
        (stage) => `
      <div class="stage-block">
        <div class="stage-banner">
          <img class="stage-banner-bg" src="${stage.bannerImg}" alt="" referrerpolicy="no-referrer" loading="lazy" onerror="this.style.display='none'" />
          <div class="stage-banner-content">
            <span class="stage-badge">${stage.badge}</span>
            <h3>${stage.name}</h3>
            <p>${stage.summary}</p>
          </div>
          <button type="button" class="btn btn-gold" data-add-stage="${stage.name}" style="position:relative;z-index:2;">
            + 整阶段打包询价
          </button>
        </div>

        <div class="cat-grid">
          ${stage.featured
            .map(
              (item) => `
            <div class="cat-card" data-open-cat="${item.cat}" data-sup-id="${item.supplierId || ""}">
              <div class="cat-thumb">
                <img src="${item.img}" alt="${item.cat}" referrerpolicy="no-referrer" loading="lazy" onerror="this.style.display='none'" />
                <span class="cat-pill ${item.supplierId ? "" : "match"}">${item.tag}</span>
              </div>
              <div class="cat-body">
                <div class="cat-name">${item.cat}</div>
                <div class="cat-vendor ${item.supplierId ? "" : "muted"}">
                  ${item.supplierId ? `✓ ${item.supplier}` : `${item.supplier} →`}
                </div>
              </div>
            </div>`
            )
            .join("")}
        </div>

        <div class="more-cats-box">
          <div class="more-cats-head">
            <span class="more-cats-label">本阶段更多可匹配品类（点击直接加入采购清单）</span>
          </div>
          <div class="more-chips">
            ${stage.moreCategories
              .map((catName) => {
                const inCart = state.cart.some((x) => x.label === catName);
                return `<button type="button" class="more-chip ${inCart ? "selected" : ""}" data-toggle-cart="${catName}">${inCart ? "✓ " : "+ "}${catName}</button>`;
              })
              .join("")}
          </div>
        </div>
      </div>`
      )
      .join("");
  }

  // ==================== 渲染 17 家严选头部厂商 ====================
  function renderSuppliers() {
    const items =
      state.supplierStage === "all"
        ? D.suppliers
        : D.suppliers.filter((s) => s.stage === state.supplierStage);

    $("#supplierTrack").innerHTML = items
      .map(
        (sup) => `
      <article class="supplier-card">
        <div class="sup-cover">
          <img src="${sup.img}" alt="${sup.name}" referrerpolicy="no-referrer" loading="lazy" onerror="this.style.display='none'" />
          <div class="sup-avatar">${sup.initial}</div>
        </div>
        <div class="sup-body">
          <div class="sup-name">${sup.name}</div>
          <div class="sup-cat">${sup.category}</div>
          <p class="sup-summary">${sup.summary}</p>
          <div class="sup-badges">
            ${sup.badges.map((b) => `<span class="sup-badge">${b}</span>`).join("")}
          </div>
          <div class="sup-actions">
            <button type="button" class="btn btn-primary" data-sup-detail="${sup.id}">查看方案与对接</button>
            <button type="button" class="btn btn-outline" data-quick-add="${sup.name}（${sup.category}）" aria-label="加入清单">+</button>
          </div>
        </div>
      </article>`
      )
      .join("");
  }

  // ==================== 渲染严选好物 ====================
  function renderMall() {
    const list =
      state.mallCat === "全部"
        ? D.mallProducts
        : D.mallProducts.filter((p) => p.category === state.mallCat);

    $("#mallGrid").innerHTML = list
      .map(
        (p) => `
      <article class="prod-card">
        <div class="prod-img-wrap">
          <img src="${p.img}" alt="${p.title}" referrerpolicy="no-referrer" loading="lazy" onerror="this.style.display='none'" />
          <span class="prod-ribbon ${p.priceType === "public" ? "public" : ""}">
            ${p.priceType === "public" ? "明码直采" : "源头集采"}
          </span>
        </div>
        <div class="prod-body">
          <h3 class="prod-title">${p.title}</h3>
          <p class="prod-specs">${p.specs}</p>
          <div class="prod-price-row">
            <span class="prod-price ${p.priceType === "quote" ? "quote" : ""}">${p.priceText}</span>
            ${p.unit ? `<span class="prod-unit">${p.unit}</span>` : ""}
          </div>
          <div class="prod-meta-foot">
            <span class="prod-vendor">${p.supplier}</span>
            <button type="button" class="btn btn-primary" style="min-height:34px;padding:0 13px;font-size:12.5px;" data-quick-add="${p.title}">
              加入清单
            </button>
          </div>
        </div>
      </article>`
      )
      .join("");
  }

  // ==================== 渲染四步流程 & 协同服务 & 合作酒店 ====================
  function renderSteps() {
    $("#stepsGrid").innerHTML = D.steps
      .map(
        (s) => `
      <div class="step-card">
        <div class="step-num">${s.num}</div>
        <h3>${s.title}</h3>
        <p>${s.desc}</p>
      </div>`
      )
      .join("");
  }

  function renderEcosystem() {
    const tab = D.ecosystemTabs.find((t) => t.id === state.ecoTab) || D.ecosystemTabs[0];
    $("#ecoPanel").innerHTML = `
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap;">
        <div style="max-width:740px;">
          <h3 style="font-family:var(--font-serif);font-size:clamp(19px,2vw,24px);color:var(--navy-900);margin-bottom:8px;">${tab.title}</h3>
          <p style="font-size:14px;color:var(--text-sub);line-height:1.7;">${tab.desc}</p>
        </div>
        <button type="button" class="btn btn-primary" data-eco-cta="${tab.presetNote}">${tab.ctaText} →</button>
      </div>
      <div class="eco-cards">
        ${tab.cards
          .map(
            (c) => `
          <div class="eco-card">
            <span class="eco-badge">${c.badge}</span>
            <h4>${c.title}</h4>
            <p>${c.detail}</p>
          </div>`
          )
          .join("")}
      </div>
    `;
  }

  function renderClients() {
    const tiles = D.clientBrands
      .map(
        (b) => `
      <div class="client-tile">
        <img src="${b.img}" alt="${b.name}" referrerpolicy="no-referrer" loading="lazy" onerror="this.style.display='none'" />
        <span>${b.name}</span>
      </div>`
      )
      .join("");

    $("#clientsGrid").innerHTML =
      tiles +
      `<div class="client-tile summary-tile">
        <strong>3000+</strong>
        <span>江西连锁及单体门店</span>
      </div>`;
  }

  // ==================== 采购表单初始化 ====================
  function renderLeadFormOptions() {
    $("#fCity").innerHTML = D.cities.map((c) => `<option value="${c}">${c}</option>`).join("");
    $("#leadTags").innerHTML = D.quickFormTags
      .map((t) => `<button type="button" class="form-tag" data-lead-tag="${t}">${t}</button>`)
      .join("");
  }

  function syncFormTagCount() {
    const active = $$("#leadTags .form-tag.on").length;
    $("#selectedTagCount").textContent = String(active);
  }

  // ==================== 采购清单（集采车） ====================
  function updateCartBadges(animate = false) {
    const count = state.cart.length;
    ["#cartBadge", "#dockCartBadge"].forEach((sel) => {
      const el = $(sel);
      if (!el) return;
      el.textContent = String(count);
      if (animate) {
        el.classList.remove("bump");
        void el.offsetWidth;
        el.classList.add("bump");
        setTimeout(() => el.classList.remove("bump"), 360);
      }
    });
  }

  function toggleCartItem(label, category = "采购需求") {
    const idx = state.cart.findIndex((x) => x.label === label);
    if (idx >= 0) {
      state.cart.splice(idx, 1);
      showToast(`已移出清单：${label}`);
    } else {
      state.cart.push({ label, category });
      showToast(`已加入采购清单：${label}`);
    }
    saveCart();
    updateCartBadges(true);
    renderStages();
  }

  function addCartItem(label, category = "采购需求") {
    if (!state.cart.some((x) => x.label === label)) {
      state.cart.push({ label, category });
      saveCart();
    }
    updateCartBadges(true);
    showToast(`已加入采购清单：${label}`);
  }

  function openCartModal() {
    const listHtml = state.cart.length
      ? state.cart
          .map(
            (item, idx) => `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;border-radius:12px;background:var(--bg-page);border:1px solid var(--border);margin-bottom:8px;">
            <div>
              <div style="font-size:14px;font-weight:700;color:var(--navy-900);">${item.label}</div>
              <div style="font-size:12px;color:var(--text-muted);">${item.category}</div>
            </div>
            <button type="button" data-remove-cart="${idx}" style="color:#9e3c3c;font-size:13px;font-weight:600;padding:6px 10px;">移除</button>
          </div>`
          )
          .join("")
      : `<div style="text-align:center;padding:34px 16px;color:var(--text-muted);font-size:14px;">清单暂为空，可在首页按环节挑选所需品类或严选好物加入。</div>`;

    openDetailModal(`
      <div style="padding:24px;">
        <h3 style="font-family:var(--font-serif);font-size:22px;color:var(--navy-900);margin-bottom:6px;">我的采购询价清单（${state.cart.length} 项）</h3>
        <p style="font-size:13.5px;color:var(--text-sub);margin-bottom:18px;">核对后可一键带入需求登记表，或直接复制清单发微信给杨秘书长快速报价。</p>
        <div style="max-height:42dvh;overflow-y:auto;margin-bottom:18px;">${listHtml}</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <button type="button" class="btn btn-primary" id="cartSyncToForm" ${state.cart.length ? "" : "disabled style='opacity:.5;'"}>带入表单登记</button>
          <button type="button" class="btn btn-gold" id="cartCopyWechat" ${state.cart.length ? "" : "disabled style='opacity:.5;'"}>复制清单发微信</button>
        </div>
      </div>
    `);
  }

  // ==================== 厂商详情弹窗 ====================
  function openSupplierModal(supId) {
    const sup = D.suppliers.find((s) => s.id === supId || (supId === "qianfeng-hvac" && s.id === "qianfeng-water") || (supId === "saicheng-cctv" && s.id === "saicheng"));
    if (!sup) return;

    openDetailModal(`
      <div>
        <div style="position:relative;height:180px;background:var(--navy-900);overflow:hidden;">
          <img src="${sup.img}" alt="${sup.name}" referrerpolicy="no-referrer" style="width:100%;height:100%;object-fit:cover;opacity:0.86;" onerror="this.style.display='none'" />
          <div style="position:absolute;inset:0;background:linear-gradient(to top, rgba(12,23,41,0.92), transparent 62%);"></div>
          <div style="position:absolute;left:22px;right:22px;bottom:16px;color:#fff;">
            <span style="display:inline-block;padding:3px 10px;border-radius:99px;background:rgba(217,174,102,0.25);border:1px solid rgba(237,208,154,0.45);color:var(--gold-300);font-size:12px;font-weight:600;margin-bottom:6px;">${sup.category}</span>
            <h3 style="font-family:var(--font-serif);font-size:24px;">${sup.name}</h3>
          </div>
        </div>
        <div style="padding:20px 22px 24px;">
          <p style="font-size:14px;color:var(--text-main);line-height:1.72;margin-bottom:16px;">${sup.summary}</p>
          <div style="background:var(--bg-page);border:1px solid var(--border);border-radius:14px;padding:14px 16px;margin-bottom:14px;">
            <div style="font-size:13px;font-weight:700;color:var(--navy-900);margin-bottom:8px;">主力供应与服务范围</div>
            <ul style="margin:0;padding-left:18px;font-size:13.5px;color:var(--text-sub);line-height:1.75;">
              ${sup.scope.map((x) => `<li>${x}</li>`).join("")}
            </ul>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:18px;font-size:13px;">
            <div style="padding:11px 13px;border-radius:12px;border:1px solid var(--border);">
              <div style="color:var(--text-muted);margin-bottom:3px;">适配门店类型</div>
              <div style="font-weight:600;color:var(--navy-900);">${sup.hotelTypes}</div>
            </div>
            <div style="padding:11px 13px;border-radius:12px;border:1px solid var(--border);">
              <div style="color:var(--text-muted);margin-bottom:3px;">本地履约保障</div>
              <div style="font-weight:600;color:var(--navy-900);">${sup.servicePromise}</div>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <button type="button" class="btn btn-primary" data-modal-add="${sup.name}（${sup.category}）">加入采购清单</button>
            <a class="btn btn-gold" href="tel:${D.brand.phoneRaw}">致电对接报价</a>
          </div>
        </div>
      </div>
    `);
  }

  function openDetailModal(html) {
    $("#detailModalBody").innerHTML = html;
    $("#detailModal").classList.add("open");
    $("#detailModal").setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeAllModals() {
    $$(".modal-backdrop.open").forEach((m) => {
      m.classList.remove("open");
      m.setAttribute("aria-hidden", "true");
    });
    document.body.style.overflow = "";
  }

  // ==================== 二维码弹窗与高清海报下载 ====================
  const logoImgObj = new Image();
  logoImgObj.src = "assets/logo.png";
  const badgeImgObj = new Image();
  badgeImgObj.src = "assets/logo-badge.png";

  function getActivePublicUrl() {
    if (window.location.protocol.startsWith("http") && !/^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname)) {
      return window.location.origin + window.location.pathname;
    }
    return D.brand.publicUrl;
  }

  function openQrModal() {
    const url = getActivePublicUrl();
    $("#qrUrlLabel").textContent = url.replace(/^https?:\/\//, "").replace(/\/$/, "");
    const draw = () => window.JX_QR.renderQRToCanvas($("#qrCanvas"), url, badgeImgObj, 224);
    if (badgeImgObj.complete && badgeImgObj.naturalWidth > 0) draw();
    else {
      badgeImgObj.onload = draw;
      draw();
    }
    $("#qrModal").classList.add("open");
    $("#qrModal").setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  // ==================== 实时全局搜索 ====================
  function buildSearchIndex() {
    const idx = [];
    D.suppliers.forEach((s) =>
      idx.push({ type: "严选厂商", title: s.name, meta: s.category, supId: s.id })
    );
    D.stages.forEach((st) => {
      st.featured.forEach((f) =>
        idx.push({ type: st.shortName, title: f.cat, meta: f.supplier, supId: f.supplierId, catName: f.cat })
      );
      st.moreCategories.forEach((c) =>
        idx.push({ type: st.shortName, title: c, meta: "60+ 优选库定向匹配", catName: c })
      );
    });
    D.mallProducts.forEach((p) =>
      idx.push({ type: "严选好物", title: p.title, meta: `${p.supplier} · ${p.priceText}`, prodTitle: p.title })
    );
    return idx;
  }

  const searchIndex = buildSearchIndex();

  function runSearch(q) {
    const term = q.trim().toLowerCase();
    const dd = $("#searchDropdown");
    $("#searchClear").classList.toggle("show", term.length > 0);
    if (!term) {
      dd.classList.remove("open");
      return;
    }
    const hits = searchIndex
      .filter((item) => (item.title + " " + item.meta + " " + item.type).toLowerCase().includes(term))
      .slice(0, 8);

    if (!hits.length) {
      dd.innerHTML = `<div class="sd-item" data-search-lead="${q.trim()}"><div><div class="sd-title">登记「${q.trim()}」定制采购需求</div><div class="sd-meta">由客户经理从全省 60+ 优选厂商库定向筛选报价</div></div><span class="sd-tag">去登记</span></div>`;
    } else {
      dd.innerHTML = hits
        .map(
          (h) => `
        <div class="sd-item" data-sd-sup="${h.supId || ""}" data-sd-cat="${h.catName || ""}" data-sd-prod="${h.prodTitle || ""}">
          <div>
            <div class="sd-title">${h.title}</div>
            <div class="sd-meta">${h.meta}</div>
          </div>
          <span class="sd-tag">${h.type}</span>
        </div>`
        )
        .join("");
    }
    dd.classList.add("open");
  }

  // ==================== 影音房预算测算 ====================
  function updateCinemaCalc() {
    const total = state.cinemaPrice * state.cinemaRooms;
    $("#roomCountLabel").textContent = String(state.cinemaRooms);
    $("#calcTotal").textContent = `¥${total.toLocaleString("zh-CN")}`;
    $("#calcBreakdown").textContent = `${state.cinemaName} × ${state.cinemaRooms} 间（含投影仪、幕布、支架与安装）`;
  }

  // ==================== 事件绑定 ====================
  function bindEvents() {
    // 顶栏滚动阴影
    window.addEventListener(
      "scroll",
      () => {
        $("#topbar").classList.toggle("scrolled", window.scrollY > 12);
      },
      { passive: true }
    );

    // PC 端 Hero 面板细腻光标跟随
    const panel = $("#heroPanel");
    if (panel && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      panel.addEventListener("pointermove", (e) => {
        const r = panel.getBoundingClientRect();
        panel.style.setProperty("--mx", `${e.clientX - r.left}px`);
        panel.style.setProperty("--my", `${e.clientY - r.top}px`);
      });
    }

    // 阶段 Tabs
    $("#stageTabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".tab-btn");
      if (!btn) return;
      $$("#stageTabs .tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      moveSlider($("#stageTabs"), $("#stageSlider"), btn);
      state.stageFilter = btn.dataset.stage;
      renderStages();
    });

    // 厂商 Tabs
    $("#supplierTabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".tab-btn");
      if (!btn) return;
      $$("#supplierTabs .tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      moveSlider($("#supplierTabs"), $("#supplierSlider"), btn);
      state.supplierStage = btn.dataset.supStage;
      renderSuppliers();
    });

    // 厂商横滑按钮
    $("#supPrev").addEventListener("click", () => {
      $("#supplierTrack").scrollBy({ left: -320, behavior: "smooth" });
    });
    $("#supNext").addEventListener("click", () => {
      $("#supplierTrack").scrollBy({ left: 320, behavior: "smooth" });
    });

    // 商城 Tabs
    $("#mallTabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".tab-btn");
      if (!btn) return;
      $$("#mallTabs .tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      moveSlider($("#mallTabs"), $("#mallSlider"), btn);
      state.mallCat = btn.dataset.cat;
      renderMall();
    });

    // 协同服务 Tabs
    $("#ecoTabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".tab-btn");
      if (!btn) return;
      $$("#ecoTabs .tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      moveSlider($("#ecoTabs"), $("#ecoSlider"), btn);
      state.ecoTab = btn.dataset.eco;
      renderEcosystem();
    });

    // 影音房测算器
    $("#calcModels").addEventListener("click", (e) => {
      const btn = e.target.closest(".calc-model-btn");
      if (!btn) return;
      $$(".calc-model-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.cinemaPrice = Number(btn.dataset.price);
      state.cinemaName = btn.dataset.name;
      updateCinemaCalc();
    });
    $("#roomRange").addEventListener("input", (e) => {
      state.cinemaRooms = Number(e.target.value);
      updateCinemaCalc();
    });
    $("#addCinemaToCart").addEventListener("click", () => {
      const total = (state.cinemaPrice * state.cinemaRooms).toLocaleString("zh-CN");
      addCartItem(`${state.cinemaName} × ${state.cinemaRooms}间（预算 ¥${total}）`, "影音房专案");
    });

    // 全局点击委托
    document.addEventListener("click", (e) => {
      const catCard = e.target.closest("[data-open-cat]");
      if (catCard) {
        const supId = catCard.dataset.supId;
        if (supId) openSupplierModal(supId);
        else toggleCartItem(catCard.dataset.openCat, "按需匹配品类");
        return;
      }

      const toggleChip = e.target.closest("[data-toggle-cart]");
      if (toggleChip) {
        toggleCartItem(toggleChip.dataset.toggleCart, "扩展采购品类");
        return;
      }

      const addStage = e.target.closest("[data-add-stage]");
      if (addStage) {
        addCartItem(`${addStage.dataset.addStage} · 全品类打包报价`, "整阶段打包");
        return;
      }

      const supDetail = e.target.closest("[data-sup-detail]");
      if (supDetail) {
        openSupplierModal(supDetail.dataset.supDetail);
        return;
      }

      const quickAdd = e.target.closest("[data-quick-add]");
      if (quickAdd) {
        addCartItem(quickAdd.dataset.quickAdd, "严选直采");
        return;
      }

      const modalAdd = e.target.closest("[data-modal-add]");
      if (modalAdd) {
        addCartItem(modalAdd.dataset.modalAdd, "严选厂商对接");
        closeAllModals();
        return;
      }

      const removeCart = e.target.closest("[data-remove-cart]");
      if (removeCart) {
        state.cart.splice(Number(removeCart.dataset.removeCart), 1);
        saveCart();
        updateCartBadges();
        renderStages();
        openCartModal();
        return;
      }

      if (e.target.closest("#cartSyncToForm")) {
        const summary = state.cart.map((x, i) => `${i + 1}. ${x.label}`).join("；");
        $("#fNote").value = summary ? `已选采购清单：${summary}` : $("#fNote").value;
        closeAllModals();
        $("#lead").scrollIntoView({ behavior: "smooth" });
        showToast("清单已自动填入下方需求登记表");
        return;
      }

      if (e.target.closest("#cartCopyWechat")) {
        const lines = [
          "【江西酒店供应链 · 采购询价清单】",
          ...state.cart.map((x, i) => `${i + 1}. ${x.label}`),
          "请客户经理协助安排看样与报价对接。"
        ].join("\n");
        copyText(lines, "采购清单已复制，可直接微信发给杨秘书长");
        return;
      }

      const ecoCta = e.target.closest("[data-eco-cta]");
      if (ecoCta) {
        $("#fStage").value = "经营合作/人才/厂商入驻";
        $("#fNote").value = ecoCta.dataset.ecoCta;
        $("#lead").scrollIntoView({ behavior: "smooth" });
        showToast("已为您预填协同对接说明");
        return;
      }

      const jumpEco = e.target.closest("[data-jump-eco]");
      if (jumpEco) {
        state.ecoTab = jumpEco.dataset.jumpEco;
        const targetBtn = $(`#ecoTabs .tab-btn[data-eco="${state.ecoTab}"]`);
        if (targetBtn) {
          $$("#ecoTabs .tab-btn").forEach((b) => b.classList.remove("active"));
          targetBtn.classList.add("active");
          moveSlider($("#ecoTabs"), $("#ecoSlider"), targetBtn);
        }
        renderEcosystem();
        $("#ecosystem").scrollIntoView({ behavior: "smooth" });
        return;
      }

      const leadTag = e.target.closest("[data-lead-tag]");
      if (leadTag) {
        leadTag.classList.toggle("on");
        syncFormTagCount();
        return;
      }

      if (e.target.closest("[data-close-modal]") || e.target.classList.contains("modal-backdrop")) {
        closeAllModals();
        return;
      }

      // 搜索下拉点击
      const sd = e.target.closest(".sd-item");
      if (sd) {
        $("#searchDropdown").classList.remove("open");
        if (sd.dataset.sdSup) {
          openSupplierModal(sd.dataset.sdSup);
        } else if (sd.dataset.sdProd) {
          addCartItem(sd.dataset.sdProd, "搜索加入");
          $("#mall").scrollIntoView({ behavior: "smooth" });
        } else if (sd.dataset.sdCat) {
          addCartItem(sd.dataset.sdCat, "搜索加入");
        } else if (sd.dataset.searchLead) {
          $("#fNote").value = `需对接品类：${sd.dataset.searchLead}`;
          $("#lead").scrollIntoView({ behavior: "smooth" });
        }
        return;
      }

      if (!e.target.closest(".search-shell")) {
        $("#searchDropdown").classList.remove("open");
      }
    });

    // 搜索框输入与热词
    const searchInput = $("#globalSearch");
    searchInput.addEventListener("input", (e) => runSearch(e.target.value));
    searchInput.addEventListener("focus", (e) => {
      if (e.target.value.trim()) runSearch(e.target.value);
    });
    $("#searchClear").addEventListener("click", () => {
      searchInput.value = "";
      runSearch("");
      searchInput.focus();
    });
    $("#searchGo").addEventListener("click", () => runSearch(searchInput.value || "布草"));
    $$(".hot-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        searchInput.value = chip.dataset.query;
        runSearch(chip.dataset.query);
      });
    });

    // 扫码弹窗与采购清单按钮
    ["#brandLogoTrigger", "#openQrBtn", "#heroQrBtn", "#footerQrBtn"].forEach((sel) => {
      const el = $(sel);
      if (el) el.addEventListener("click", openQrModal);
    });

    ["#openCartBtn", "#mobileCartBtn", "#dockCartBtn", "#openCartFromMall"].forEach((sel) => {
      const el = $(sel);
      if (el) el.addEventListener("click", openCartModal);
    });

    // 下载高清扫码海报 PNG
    $("#downloadPosterBtn").addEventListener("click", () => {
      const url = getActivePublicUrl();
      const label = url.replace(/^https?:\/\//, "").replace(/\/$/, "");
      const posterCanvas = window.JX_QR.generatePosterCanvas(url, logoImgObj, badgeImgObj, label);
      const a = document.createElement("a");
      a.download = "江西酒店供应链服务中心_扫码访问海报.png";
      a.href = posterCanvas.toDataURL("image/png");
      a.click();
      showToast("高清扫码海报已开始保存");
    });

    $("#copySiteLinkBtn").addEventListener("click", () => {
      copyText(getActivePublicUrl(), "官网访问链接已复制，微信发送即可打开");
    });

    $("#copyWechatBtn").addEventListener("click", () => {
      copyText("18707050052", "杨秘书长微信号 18707050052 已复制");
    });

    // 需求登记表单提交（一键生成结构化采购单并复制）
    $("#leadForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const hotel = $("#fHotel").value.trim();
      const name = $("#fName").value.trim();
      const phone = $("#fPhone").value.trim();
      if (!hotel || !name || !phone) {
        showToast("请先填写酒店名称、称呼和联系电话");
        return;
      }
      const tags = $$("#leadTags .form-tag.on").map((b) => b.dataset.leadTag);
      const city = $("#fCity").value;
      const stage = $("#fStage").value;
      const rooms = $("#fRooms").value;
      const note = $("#fNote").value.trim();

      const summary = [
        "【江西酒店供应链 · 采购需求登记】",
        `项目名称：${hotel}（${city}）`,
        `联系人：${name}  ${phone}`,
        `项目阶段：${stage} ｜ 规模：${rooms}`,
        tags.length ? `对接品类：${tags.join("、")}` : "",
        state.cart.length ? `已选清单：${state.cart.map((x) => x.label).join("；")}` : "",
        note ? `补充说明：${note}` : ""
      ]
        .filter(Boolean)
        .join("\n");

      copyText(summary, "采购对接单已生成并复制，可直接微信发送或致电杨秘书长");
      openDetailModal(`
        <div style="padding:26px 24px;">
          <div style="display:inline-flex;align-items:center;gap:6px;padding:4px 12px;border-radius:99px;background:#e8f6ee;color:#157347;font-size:12.5px;font-weight:700;margin-bottom:10px;">✓ 采购对接单已整理并复制</div>
          <h3 style="font-family:var(--font-serif);font-size:21px;color:var(--navy-900);margin-bottom:10px;">可直接发微信或致电杨秘书长快速对接</h3>
          <pre style="white-space:pre-wrap;font-family:var(--font-sans);font-size:13.5px;line-height:1.7;background:var(--bg-page);border:1px solid var(--border);border-radius:14px;padding:14px;margin:0 0 18px;color:var(--text-main);">${summary}</pre>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <a class="btn btn-gold" href="tel:${D.brand.phoneRaw}">立即致电 187 0705 0052</a>
            <button type="button" class="btn btn-outline" data-close-modal>继续浏览官网</button>
          </div>
        </div>
      `);
    });

    // Esc 关闭弹窗
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAllModals();
    });

    // 视口变化或折叠屏展开/旋转时重新对齐滑块
    window.addEventListener("resize", () => requestAnimationFrame(syncAllSliders));
    window.addEventListener("orientationchange", () => setTimeout(syncAllSliders, 120));
  }

  // ==================== 滚动显现观察器 ====================
  function initReveal() {
    if (!("IntersectionObserver" in window)) {
      $$(".reveal").forEach((el) => el.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
    );
    $$(".reveal").forEach((el) => io.observe(el));
  }

  // ==================== 启动 ====================
  function boot() {
    renderHeroMetrics();
    renderPillars();
    renderStages();
    renderSuppliers();
    renderMall();
    renderSteps();
    renderEcosystem();
    renderClients();
    renderLeadFormOptions();
    updateCinemaCalc();
    updateCartBadges(false);
    bindEvents();
    initReveal();
    requestAnimationFrame(() => setTimeout(syncAllSliders, 60));
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();

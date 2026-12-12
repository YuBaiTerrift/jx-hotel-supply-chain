(() => {
  "use strict";
  const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  let pendingPrompt = null;
  const action = document.querySelector("#install-action");
  const status = document.querySelector("#install-status");
  const heading = document.querySelector("#install-heading");
  const intro = document.querySelector("#install-intro");
  const steps = document.querySelector("#install-steps");
  const ua = navigator.userAgent;
  const inChat = /MicroMessenger|wxwork|DingTalk/i.test(ua);
  const ios = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(ua);
  function showSteps(title, description, items) {
    if (!heading) return;
    heading.textContent = title; intro.textContent = description;
    steps.replaceChildren(...items.map(([text, cue]) => {
      const li = document.createElement("li"); li.textContent = text;
      if (cue) { const span = document.createElement("span"); span.className = "install-menu-cue"; span.textContent = cue; li.append(span); }
      return li;
    }));
  }
  function installed() {
    pendingPrompt = null;
    if (action) action.hidden = true;
    document.querySelector(".install-nudge")?.remove();
    showSteps(standalone() ? "已从桌面打开" : "浏览器已接受安装", standalone() ? "以后从手机桌面的“酒店供应链”图标进入。" : "请回到桌面确认图标。若长时间没有出现，可进入系统后通过浏览器菜单创建快捷方式。", []);
    try { localStorage.setItem("jx-desktop-tip-v1", "seen"); } catch {}
  }
  if (heading) {
    if (standalone()) installed();
    else if (inChat) showSteps("先用浏览器打开", "当前在应用内，需切换浏览器后添加。只需设置一次。", [
      ["点右上角的菜单", "右上角 ↗ ···"],
      [ios ? "选择用 Safari 打开；没有此项时，复制下方链接到 Safari" : "选择在浏览器打开；没有此项时，复制下方链接到浏览器", "在浏览器打开 ↗"],
      ["回来按照对应手机的步骤添加", "添加到桌面"]
    ]);
    else if (ios) showSteps("iPhone 添加步骤", "建议使用 Safari 浏览器。网页不能替你自动添加，请按下面三步操作。", [
      ["先点下方“进入系统”，再点 Safari 分享按钮（可能在菜单里）", "分享 ↑"],
      ["在分享菜单中向下找到添加到主屏幕", "＋ 添加到主屏幕"],
      ["如出现“作为网页 App 打开”，保持开启，再点添加", "添加 ✓"]
    ]);
    else if (android) showSteps("安卓手机添加步骤", /HeyTap|OppoBrowser/i.test(ua) ? "部分 OPPO 自带浏览器没有桌面入口。若菜单只有收藏或视界，请复制下方链接到 Chrome，再按提示添加。" : "有添加按钮时直接点它。若安装后桌面没有图标，可进入系统后用菜单创建快捷方式。", [
      ["先点下方“进入系统”，登录后点浏览器更多菜单", "☰ / ···"],
      ["选择添加到主屏幕或添加到桌面；Chrome 可选创建快捷方式", "添加到主屏幕"],
      ["在弹窗中确认；如果系统询问桌面快捷方式权限，允许后重试", "添加 ✓"]
    ]);
    else showSteps("把系统放到桌面", "使用 Chrome 或 Edge 时可通过地址栏或浏览器菜单安装；Safari 可在文件菜单中添加到程序坞。", [["打开浏览器菜单", "···"], ["选择安装应用或添加到桌面；也可以复制链接到手机", "安装应用"]]);
    const link = document.querySelector("#install-link");
    link.value = 'https://yubaiterrift.github.io/jx-hotel-supply-chain/go/install.html';
    document.querySelector("#install-copy").addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(link.value); status.textContent = "链接已复制，粘贴到浏览器地址栏打开。"; }
      catch { link.focus(); link.select(); status.textContent = "请长按链接选择复制，再粘贴到浏览器打开。"; }
    });
  }
  window.addEventListener("beforeinstallprompt", (event) => {
    if (inChat || ios || standalone()) return;
    event.preventDefault(); pendingPrompt = event;
    if (action) { action.hidden = false; action.disabled = false; }
  });
  action?.addEventListener("click", async () => {
    if (!pendingPrompt) return;
    const prompt = pendingPrompt; pendingPrompt = null; action.disabled = true;
    try {
      await prompt.prompt(); const choice = await prompt.userChoice;
      status.textContent = choice.outcome === "accepted" ? "已确认，请等待系统完成添加，再到桌面查看图标。" : "已取消。需要时可以使用浏览器菜单重新添加。";
    } catch { status.textContent = "暂时无法弹出安装窗口，请使用上面的浏览器菜单步骤。"; }
    action.hidden = true;
  });
  window.addEventListener("appinstalled", installed);
  // No cached business pages or API responses: account switching and releases stay online.
  if ("serviceWorker" in navigator && window.isSecureContext) {
    navigator.serviceWorker.register("./desktop-sw.js", { updateViaCache: "none" }).catch(() => {});
  }
  if (!heading && (android || ios)) {
    let timer;
    const observer = new MutationObserver(checkLogin);
    function checkLogin() {
      if (!window.hotelAssocApi?.currentUser || standalone()) return;
      observer.disconnect(); clearTimeout(timer);
      try { if (localStorage.getItem("jx-desktop-tip-v1")) return; localStorage.setItem("jx-desktop-tip-v1", "seen"); } catch { return; }
      const tip = document.createElement("aside"); tip.className = "install-nudge"; tip.setAttribute("aria-label", "添加桌面提示");
      tip.innerHTML = '<p><strong>添加到桌面，下次直接打开</strong></p><div><a href="/install">立即添加</a><button type="button">暂时不用</button></div>';
      tip.querySelector("button").onclick = () => tip.remove(); document.body.append(tip);
    }
    observer.observe(document.body, { childList: true, subtree: true });
    timer = setTimeout(() => observer.disconnect(), 30000); checkLogin();
  }
})();

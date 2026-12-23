(() => {
  const C = window.CONFIG;
  const TZ = C.timezone;
  const $ = (s) => document.querySelector(s);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  document.documentElement.dataset.theme = C.theme || "blush";

  const state = { date: "", period: "", time: "", activities: new Set(), foodPicks: new Set(), customFood: "", drinks: new Set(), note: "" };
  const openTitle = `${C.recipientName}，奶蛙有件事想问你`;
  const askTitle = "愿意和我一起出去吗？";

  // --- 时间：日期来自日历，具体时刻按 TZ（Asia/Shanghai）本地时间解释。
  const offsetMs = (ms) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
      timeZone: TZ, hourCycle: "h23",
      year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric",
    }).formatToParts(ms).map((x) => [x.type, +x.value]));
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000;
  };
  const instant = (str) => {
    if (/(Z|[+-]\d\d:\d\d)$/i.test(str)) return new Date(str);
    const guess = Date.parse(str.replace(" ", "T") + ":00Z");
    return new Date(guess - offsetMs(guess - offsetMs(guess)));
  };
  const fmt = (d) => new Intl.DateTimeFormat("zh-CN", {
    timeZone: TZ, weekday: "long", day: "numeric", month: "long", year: "numeric",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).format(d);
  const todayYmd = () => {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
      timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit",
    }).formatToParts(new Date()).map((x) => [x.type, x.value]));
    return `${p.year}-${p.month}-${p.day}`;
  };
  const periodCfg = (key) => ((C.dateQuestion && C.dateQuestion.periods) || []).find((p) => p.key === key);
  const periodLabel = (key) => (periodCfg(key) || {}).label || "";
  const selectedAt = () => (state.date && state.time ? instant(`${state.date} ${state.time}`) : null);
  const whenText = () => {
    const at = selectedAt();
    return at ? `${fmt(at)}（${periodLabel(state.period)}）` : "时间待定";
  };
  const menu = (k) => {
    const base = C.menus && C.menus[state.period];
    return (base && base[k]) || [];
  };
  const picks = () => {
    const base = C.foodPicks && C.foodPicks[state.period];
    return Array.isArray(base) ? base : [];
  };
  const hasFood = () => {
    const kw = C.foodTriggerKeywords || [];
    return [...state.activities].some((a) => kw.some((k) => a.includes(k)));
  };

  const el = (tag, props = {}, ...kids) => {
    const e = Object.assign(document.createElement(tag), props);
    kids.forEach((k) => e.append(k));
    return e;
  };

  // --- 页面切换
  function setLabels() {
    const order = ["date", "activity", ...(hasFood() ? ["food"] : []), "note"];
    document.querySelectorAll("[data-step] .label[data-n]").forEach((l) => {
      const i = order.indexOf(l.closest("[data-step]").dataset.step);
      if (i >= 0) l.textContent = `第 ${i + 1} / ${order.length} 步`;
    });
  }
  function show(id) {
    document.querySelectorAll("[data-step]").forEach((s) => (s.hidden = s.dataset.step !== id));
    const h = document.querySelector(`[data-step="${id}"] h1, [data-step="${id}"] h2`);
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    window.scrollTo(0, 0);
    if (id === "ask") resetNoPosition();
    if (window.Giphy) loadGifs(id);
  }
  document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => show(b.dataset.go)));

  // --- 愿意页的爱心特效
  const FX = {
    confetti: ["🎉", "✨", "💖", "🌸"], hearts: ["💖", "💗", "💕", "❤️"],
    stars: ["⭐", "✨", "🌟", "💫"], balloons: ["🎈", "🎈", "🎉", "🎈"],
    snow: ["❄️", "✨", "🎄", "⭐"], roses: ["🌹", "💖", "🌸", "💗"],
  };
  function burst() {
    if (reduceMotion.matches) return;
    const box = $("#confetti"), set = FX[C.effect] || FX.confetti;
    box.dataset.fx = C.effect;
    for (let i = 0; i < 28; i++) {
      const s = el("span", { textContent: set[i % set.length] });
      s.style.left = Math.random() * 100 + "%";
      s.style.animationDelay = Math.random() * 0.6 + "s";
      box.append(s);
      setTimeout(() => s.remove(), 3500);
    }
  }

  // --- 标题与图片
  document.querySelectorAll("[data-open-title]").forEach((e) => (e.textContent = openTitle));
  document.querySelectorAll("[data-ask-title]").forEach((e) => (e.textContent = askTitle));
  $("#sadText").textContent = C.sadText;
  const G = window.Giphy;
  const unavailable = (f) => G && f.replaceChildren(G.GiphyFallback());
  document.querySelectorAll("[data-img]").forEach((f) => {
    const page = f.dataset.img, { url, giphy, hide } = C.images[page];
    const fail = function () { this.remove(); unavailable(f); };
    if (giphy && G) f.replaceWith(G.GiphyGif(giphy));
    else if (!url && hide) f.remove();
    else if (!url) { f.classList.add("gif-placeholder"); f.textContent = "Placeholder for your GIF"; }
    else if (/\.(mp4|webm)(\?|$)/i.test(url)) {
      f.append(el("video", { src: url, autoplay: true, loop: true, muted: true, playsInline: true, onerror: fail }));
    } else f.append(el("img", { src: url, alt: "", onerror: fail }));
  });
  const askPic = $("#askPic");
  const askInitialNode = askPic.firstElementChild;
  let askPhase = "smile";
  const preload = ["gifs/naiwa-ask-no-1.webp", "gifs/naiwa-ask-no-2.webp", "gifs/naiwa-ask-no-3.gif"];
  preload.forEach((src) => { const img = new Image(); img.src = src; });

  function restoreAskImage() {
    askPhase = "smile";
    if (!askInitialNode) return;
    askPic.replaceChildren(askInitialNode);
  }
  function setAskImage(count) {
    if (!askPic || !askInitialNode) return;
    if (count <= 0) { restoreAskImage(); return; }
    const phase = count <= 3 ? "ask1" : count <= 7 ? "ask2" : "ask3";
    const src = phase === "ask1" ? preload[0] : phase === "ask2" ? preload[1] : preload[2];
    if (askPhase === phase) return;
    askPhase = phase;
    const img = el("img", { src, alt: "" });
    img.addEventListener("error", () => restoreAskImage());
    askPic.replaceChildren(img);
  }
  const loadGifs = (id) => document.querySelectorAll(`[data-step="${id}"] .gg-wrap`).forEach((w) => w.load());
  loadGifs("open");

  // --- 愿意 / 不要：躲避、缩小、文案轮换
  const yesBtn = $("#yes"), noBtn = $("#no"), arena = $("#yesno");
  const DODGE_SENSE = 24;       // 指针进入按钮外扩 24px 感应区就躲
  const DODGE_COOLDOWN = 500;   // 躲完 500ms 内不再躲，点中有效
  const DODGE_REST = 2000;      // 连续躲 12 次后停下 2 秒
  const DODGE_REST_AT = 12;
  const TOTAL_NO = C.noMessages.length;
  let noCount = 0;
  let noScale = 1;
  let yesScale = 1;
  let noX = 0;
  let noY = 0;
  let dodgeStreak = 0;
  let cooldownUntil = 0;
  let pausedUntil = 0;
  let ignoreNextClick = false;
  let ignoreTimer = 0;
  let hintTimer = 0;
  let sadTimer = 0;
  let leavingAsk = false;

  const now = () => performance.now();
  const applyNoTransform = () => {
    noBtn.style.transform = `translate(${noX}px, ${noY}px) scale(${noScale})`;
  };
  const applyYesTransform = () => {
    yesBtn.style.transform = `scale(${yesScale})`;
  };
  const pointRectDistance = (x, y, r) => {
    const dx = Math.max(r.left - x, 0, x - r.right);
    const dy = Math.max(r.top - y, 0, y - r.bottom);
    return Math.hypot(dx, dy);
  };
  const intersects = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

  function clearHint() {
    clearTimeout(hintTimer);
    $("#noHint").textContent = "";
  }
  function resetNoPosition() {
    noX = 0; noY = 0;
    noBtn.style.transitionDuration = "0ms";
    applyNoTransform();
  }

  function chooseDodgeTarget(px, py) {
    const a = arena.getBoundingClientRect();
    const bw = noBtn.offsetWidth, bh = noBtn.offsetHeight;
    const vw = bw * noScale, vh = bh * noScale;
    const baseLeft = noBtn.offsetLeft, baseTop = noBtn.offsetTop;
    const offX = (bw - vw) / 2, offY = (bh - vh) / 2;
    const margin = 6;
    const minTX = margin - baseLeft - offX;
    const maxTX = a.width - margin - vw - baseLeft - offX;
    const minTY = margin - baseTop - offY;
    const maxTY = a.height - margin - vh - baseTop - offY;
    if (maxTX <= minTX || maxTY <= minTY) return null;

    const yr = yesBtn.getBoundingClientRect();
    const keep = 10;
    const yesBox = {
      left: yr.left - a.left - keep, top: yr.top - a.top - keep,
      right: yr.right - a.left + keep, bottom: yr.bottom - a.top + keep,
    };
    const minDist = Math.max(70, 110 - noCount * 4);
    const fits = (tx, ty) => {
      const left = baseLeft + offX + tx, top = baseTop + offY + ty;
      const box = { left, top, right: left + vw, bottom: top + vh };
      if (left < margin - 0.5 || top < margin - 0.5 || left + vw > a.width - margin + 0.5 || top + vh > a.height - margin + 0.5) return false;
      if (intersects(box, yesBox)) return false;
      return true;
    };
    const distTo = (tx, ty) => {
      const cx = a.left + baseLeft + offX + tx + vw / 2;
      const cy = a.top + baseTop + offY + ty + vh / 2;
      return Math.hypot(cx - px, cy - py);
    };

    for (let i = 0; i < 80; i++) {
      const tx = minTX + Math.random() * (maxTX - minTX);
      const ty = minTY + Math.random() * (maxTY - minTY);
      if (fits(tx, ty) && (px == null || distTo(tx, ty) >= minDist)) return { x: tx, y: ty };
    }
    // 空间不够拉开理想距离时，从边界/角落候选中挑离指针最远的合法位置
    const xs = [minTX, maxTX, (minTX + maxTX) / 2];
    const ys = [minTY, maxTY, (minTY + maxTY) / 2];
    let best = null, bestScore = -1;
    xs.forEach((tx) => ys.forEach((ty) => {
      if (!fits(tx, ty)) return;
      const score = px == null ? Math.random() : distTo(tx, ty);
      if (score > bestScore) { bestScore = score; best = { x: tx, y: ty }; }
    }));
    return best;
  }

  function keepNoInSafeArea() {
    const a = arena.getBoundingClientRect();
    const bw = noBtn.offsetWidth, bh = noBtn.offsetHeight;
    const vw = bw * noScale, vh = bh * noScale;
    const left = noBtn.offsetLeft + (bw - vw) / 2 + noX;
    const top = noBtn.offsetTop + (bh - vh) / 2 + noY;
    const box = { left, top, right: left + vw, bottom: top + vh };
    const yr = yesBtn.getBoundingClientRect();
    const yesBox = {
      left: yr.left - a.left - 8, top: yr.top - a.top - 8,
      right: yr.right - a.left + 8, bottom: yr.bottom - a.top + 8,
    };
    const outside = left < 4 || top < 4 || left + vw > a.width - 4 || top + vh > a.height - 4;
    if (!outside && !intersects(box, yesBox)) return;
    const target = chooseDodgeTarget(null, null);
    if (!target) return;
    noBtn.style.transitionDuration = "150ms";
    noX = target.x; noY = target.y;
    applyNoTransform();
  }

  function showPausedHint() {
    $("#noHint").textContent = "奶蛙跑累了……";
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => {
      if (now() >= pausedUntil) $("#noHint").textContent = "";
    }, DODGE_REST);
  }

  function tryDodge(px, py) {
    if (reduceMotion.matches) return false;
    if (now() < cooldownUntil || now() < pausedUntil) return false;
    const target = chooseDodgeTarget(px, py);
    if (!target) return false;
    const dur = Math.max(120, 180 - noCount * 6);
    noBtn.style.transitionDuration = dur + "ms";
    noX = target.x; noY = target.y;
    applyNoTransform();
    cooldownUntil = now() + DODGE_COOLDOWN;
    dodgeStreak++;
    if (dodgeStreak >= DODGE_REST_AT) {
      dodgeStreak = 0;
      pausedUntil = now() + DODGE_REST;
      showPausedHint();
    }
    return true;
  }

  arena.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
    if (reduceMotion.matches) return;
    if (now() < cooldownUntil || now() < pausedUntil) return;
    if (pointRectDistance(e.clientX, e.clientY, noBtn.getBoundingClientRect()) <= DODGE_SENSE) {
      tryDodge(e.clientX, e.clientY);
    }
  });
  noBtn.addEventListener("pointerenter", (e) => {
    if (e.pointerType === "mouse" || e.pointerType === "pen") tryDodge(e.clientX, e.clientY);
  });

  function onTouchDown(x, y) {
    if (now() < pausedUntil || now() < cooldownUntil) {
      ignoreNextClick = false;
      return;
    }
    if (tryDodge(x, y)) {
      ignoreNextClick = true;
      clearTimeout(ignoreTimer);
      ignoreTimer = setTimeout(() => { ignoreNextClick = false; }, 420);
    }
  }
  noBtn.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") return;
    onTouchDown(e.clientX, e.clientY);
  });
  if (!window.PointerEvent) {
    noBtn.addEventListener("touchstart", (e) => {
      const t = e.touches && e.touches[0];
      if (t) onTouchDown(t.clientX, t.clientY);
    }, { passive: true });
  }

  noBtn.addEventListener("click", () => {
    if (ignoreNextClick) { ignoreNextClick = false; clearTimeout(ignoreTimer); return; }
    if (leavingAsk) return;
    if (noCount >= TOTAL_NO) { leavingAsk = false; show("forced"); return; }
    noCount++;
    dodgeStreak = 0;
    pausedUntil = 0;
    clearHint();
    noScale = Math.max(0.45, noScale * 0.85);
    yesScale = Math.min(1.6, yesScale * 1.08);
    noBtn.style.transitionDuration = "180ms";
    applyNoTransform();
    applyYesTransform();
    $("#noMsg").textContent = C.noMessages[noCount - 1];
    setAskImage(noCount);
    keepNoInSafeArea();
    if (noCount >= TOTAL_NO) {
      leavingAsk = true;
      clearTimeout(sadTimer);
      sadTimer = setTimeout(() => { leavingAsk = false; show("forced"); }, 900);
    }
  });

  function resetNo() {
    clearTimeout(sadTimer);
    clearTimeout(ignoreTimer);
    clearHint();
    noCount = 0; noScale = 1; yesScale = 1; noX = 0; noY = 0;
    dodgeStreak = 0; cooldownUntil = 0; pausedUntil = 0;
    ignoreNextClick = false; leavingAsk = false;
    noBtn.style.cssText = "";
    yesBtn.style.cssText = "";
    $("#noMsg").textContent = "";
    $("#noHint").textContent = "";
    restoreAskImage();
  }

  $("#tryAgain").addEventListener("click", () => { resetNo(); show("ask"); });
  $("#forcedNext").addEventListener("click", () => { show("happy"); burst(); });
  yesBtn.addEventListener("click", () => {
    clearTimeout(sadTimer);
    leavingAsk = false;
    show("happy");
    burst();
  });

  window.addEventListener("resize", () => {
    if (!$('[data-step="ask"]').hidden) resetNoPosition();
  });
  if (reduceMotion.addEventListener) {
    reduceMotion.addEventListener("change", () => { if (reduceMotion.matches) resetNoPosition(); });
  }

  // --- 选项
  function option(type, name, value, text, onChange) {
    const input = el("input", { type, name, value });
    input.addEventListener("change", () => onChange(input));
    return { input, node: el("label", { className: "opt" }, input, el("b", { textContent: text })) };
  }

  // --- 日期问卷：日历选日期 → 选上午/下午/晚上 → 选具体时刻
  const dateInput = $("#dateInput"), timeSel = $("#timeSel");
  dateInput.min = todayYmd();
  dateInput.addEventListener("change", () => {
    state.date = dateInput.value;
    $("#dateErr").textContent = "";
  });

  function renderTimes() {
    const cfg = periodCfg(state.period);
    const times = cfg ? cfg.times : [];
    timeSel.replaceChildren(
      el("option", { value: "", textContent: cfg ? "选具体几点" : "先选时段再选具体时刻" }),
      ...times.map((t) => el("option", { value: t, textContent: t })),
    );
    timeSel.disabled = !cfg;
    state.time = cfg && times.includes(state.time) ? state.time : "";
    timeSel.value = state.time;
  }
  C.dateQuestion.periods.forEach((p) => {
    const o = option("radio", "period", p.key, p.label, (input) => {
      if (!input.checked) return;
      state.period = p.key;
      state.activities.clear();
      state.foodPicks.clear();
      state.drinks.clear();
      renderTimes();
      renderActs();
      setLabels();
      $("#dateErr").textContent = "";
    });
    $("#periods").append(o.node);
  });
  timeSel.addEventListener("change", () => {
    state.time = timeSel.value;
    $("#dateErr").textContent = "";
  });

  function renderActs() {
    const acts = menu("activities");
    [...state.activities].forEach((a) => !acts.includes(a) && state.activities.delete(a));
    $("#acts").replaceChildren(...acts.map((a) => {
      const o = option("checkbox", "act", a, a, (i) => {
        if (i.checked) state.activities.add(a); else state.activities.delete(a);
        setLabels();
        $("#actErr").textContent = "";
      });
      o.input.checked = state.activities.has(a);
      return o.node;
    }));
  }

  function renderFoodPage() {
    $("#foodSpot").textContent = (C.foodPicks && C.foodPicks.spot) || "【待填：城市/商圈】";
    const list = picks();
    [...state.foodPicks].forEach((n) => !list.some((p) => p.name === n) && state.foodPicks.delete(n));
    $("#foodPicks").replaceChildren(...list.map((p) => {
      const o = option("checkbox", "pick", p.name, p.name, (i) => (i.checked ? state.foodPicks.add(p.name) : state.foodPicks.delete(p.name)));
      o.input.checked = state.foodPicks.has(p.name);
      if (p.meta) o.node.append(el("small", { textContent: p.meta }));
      if (p.dish) o.node.append(el("small", { textContent: `招牌：${p.dish}` }));
      return o.node;
    }));
    $("#foodPicks").closest(".grp").hidden = !list.length;
    const ds = menu("drinks");
    [...state.drinks].forEach((v) => !ds.includes(v) && state.drinks.delete(v));
    $("#drinks").replaceChildren(...ds.map((v) => {
      const o = option("checkbox", "drink", v, v, (i) => (i.checked ? state.drinks.add(v) : state.drinks.delete(v)));
      o.input.checked = state.drinks.has(v);
      return o.node;
    }));
    $("#drinks").closest(".grp").hidden = !ds.length;
  }

  $("#dateNext").addEventListener("click", () => {
    const err = $("#dateErr");
    if (!state.date) { err.textContent = "先在日历上选个日期吧。"; return; }
    if (state.date < todayYmd()) { err.textContent = "选一个今天或之后的日期吧。"; return; }
    if (!state.period) { err.textContent = "再选一下上午、下午还是晚上。"; return; }
    if (!state.time) { err.textContent = "再选一下具体几点吧。"; return; }
    err.textContent = "";
    renderActs();
    setLabels();
    show("activity");
  });
  $("#actBack").addEventListener("click", () => show("date"));
  $("#actNext").addEventListener("click", () => {
    if (!state.activities.size) { $("#actErr").textContent = "至少选一个活动再继续吧。"; return; }
    $("#actErr").textContent = "";
    if (hasFood()) { renderFoodPage(); setLabels(); show("food"); }
    else { setLabels(); show("note"); }
  });
  $("#foodBack").addEventListener("click", () => show("activity"));
  $("#foodNext").addEventListener("click", () => show("note"));
  $("#customFood").addEventListener("input", (e) => (state.customFood = e.target.value.trim()));
  $("#noteBack").addEventListener("click", () => show(hasFood() ? "food" : "activity"));
  $("#note").addEventListener("input", (e) => (state.note = e.target.value.trim()));
  setLabels();

  // --- 汇总
  const list = (items) => items.join("、") || "没有特别偏好";
  const foodText = () => list([...state.foodPicks, state.customFood].filter(Boolean));
  const plan = () => [
    ["时间", whenText()],
    ["活动", list([...state.activities])],
    ...(hasFood() ? [["想吃的", foodText()], ["想喝的", list([...state.drinks])]] : []),
    ["留言", state.note || "未填写"],
  ];
  const fill = (dl) => {
    dl.replaceChildren();
    plan().forEach(([k, v]) => dl.append(el("dt", { textContent: k }), el("dd", { textContent: v })));
  };
  $("#toReview").addEventListener("click", () => { fill($("#reviewList")); $("#sendErr").textContent = ""; show("review"); });

  function copyText() {
    return [
      "奶蛙约会回复",
      `称呼：${C.recipientName}`,
      ...plan().map(([k, v]) => `${k}：${v}`),
    ].join("\n");
  }
  $("#copyResult").addEventListener("click", async () => {
    const hint = $("#copyHint");
    const text = copyText();
    let ok = false;
    if (navigator.clipboard && window.isSecureContext) {
      try { await navigator.clipboard.writeText(text); ok = true; } catch (_) { ok = false; }
    }
    if (!ok) {
      const ta = el("textarea", { value: text });
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed"; ta.style.left = "-9999px"; ta.style.top = "0";
      document.body.append(ta);
      ta.select(); ta.setSelectionRange(0, text.length);
      try { ok = document.execCommand("copy"); } catch (_) { ok = false; }
      ta.remove();
    }
    hint.textContent = ok ? "已复制，可以直接粘贴发给我" : "复制失败，请长按上方文字手动复制";
  });

  // --- 发送（只有 endpoint 确认成功才进成功页；测试时不要真的提交）
  $("#send").addEventListener("click", async () => {
    const btn = $("#send"), err = $("#sendErr");
    err.textContent = "";
    if (!C.endpoint || /YOUR_FORM_ID|【待填】/.test(C.endpoint)) {
      err.textContent = "表单链接还没配置好，暂时没有发送。请先把 config.js 里的 endpoint 换成你的 Formspree 链接。";
      return;
    }
    const at = selectedAt();
    if (!at) { err.textContent = "时间好像没选完整，回去补一下日期和时刻吧。"; return; }
    btn.disabled = true; btn.textContent = "发送中…";
    const wantsFood = hasFood();
    try {
      const res = await fetch(C.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          _subject: C.emailSubject,
          invitation_id: C.invitationId,
          response: "yes",
          recipient_name: C.recipientName,
          date: state.date,
          period: periodLabel(state.period),
          time: state.time,
          selected_date: `${whenText()} (${at.toISOString()})`,
          timezone: TZ,
          activities: [...state.activities].join(", "),
          food_picks: wantsFood ? [...state.foodPicks].join(", ") : "",
          custom_food: wantsFood ? state.customFood : "",
          drink_choices: wantsFood ? [...state.drinks].join(", ") : "",
          note: state.note,
          submitted_at: new Date().toISOString(),
        }),
      });
      if (!res.ok) throw new Error(res.status);
      fill($("#finalList"));
      showIcs();
      $("#copyHint").textContent = "";
      show("success");
      burst();
    } catch {
      err.textContent = "网络好像开小差了，你的选择还留在这里，再试一次吧。";
      btn.disabled = false; btn.textContent = "发给我";
    }
  });

  // --- .ics：按所选日期与具体时刻生成；按 UTC 写入，导入日历时对应上海时间
  function showIcs() {
    const at = selectedAt(), a = $("#ics");
    if (!at) { a.hidden = true; return; }
    const z = (d) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
    const end = new Date(+at + C.event.durationMinutes * 60000);
    const esc = (t) => t.replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n");
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//date-invite//EN", "BEGIN:VEVENT",
      `UID:${C.invitationId}@date-invite`, `DTSTAMP:${z(new Date())}`, `DTSTART:${z(at)}`, `DTEND:${z(end)}`,
      `SUMMARY:${esc(C.event.title)}`, `LOCATION:${esc(C.event.location)}`,
      `DESCRIPTION:${esc(plan().slice(1, -1).map((p) => p.join(": ")).join("\n"))}`,
      "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    a.download = "naiwa-date.ics";
    a.hidden = false;
  }
})();

const SAMPLE_PO = `발주번호,거래처명,거래일,품목코드,품목명,수량,계약단가,공급가액,비고
PO-2612-001,한빛식자재유통,2026-12-01,OIL-18L,대두유 18L,20,38000,760000,정상 발주
PO-2612-002,한빛식자재유통,2026-12-02,FLR-20K,중력분 밀가루 20kg,30,24500,735000,정상 발주
PO-2612-003,한빛식자재유통,2026-12-03,SAU-10K,양조간장 10L,15,19000,285000,단가 인상 전 계약단가 적용
PO-2612-004,한빛식자재유통,2026-12-04,SUG-15K,백설탕 15kg,25,21000,525000,정상 발주
PO-2612-005,한빛식자재유통,2026-12-05,CKN-10K,냉동 닭정육 10kg,12,68000,816000,1박스 파손 반품 예정
PO-2612-006,한빛식자재유통,2026-12-06,PPR-500,일회용 탕용기 500개입,10,42000,420000,정상 발주
PO-2612-007,한빛식자재유통,2026-12-07,RIC-20K,국내산 쌀 20kg,40,49000,1960000,2포 결품으로 38포만 실입고
PO-2612-008,한빛식자재유통,2026-12-08,CHS-02K,모짜렐라 치즈 2kg,18,18500,333000,정상 발주
PO-2612-009,한빛식자재유통,2026-12-09,GAR-05K,국내산 다진마늘 5kg,8,31000,248000,명세서 누락 테스트용
PO-2612-010,한빛식자재유통,2026-12-10,SES-01L,참기름 1.8L,10,27000,270000,정상 발주`;

const SAMPLE_STMT = `명세서번호,발주번호,거래처명,거래일,품목코드,품목명,수량,청구단가,청구금액,비고
ST-2612-101,PO-2612-001,한빛식자재유통,2026-12-01,OIL-18L,식용유 18L(말통),20,38000,760000,품목명 별칭 표기
ST-2612-102,PO-2612-002,한빛식자재유통,2026-12-02,FLR-20K,중력분 밀가루 20kg,30,24500,735000,정상
ST-2612-103,PO-2612-003,한빛식자재유통,2026-12-03,SAU-10K,양조간장 10L,15,21000,315000,단가 차이(+2000원/개)
ST-2612-104,PO-2612-004,한빛식자재유통,2026-12-04,SUG-15K,백설탕 15kg,25,21000,525000,정상
ST-2612-105,PO-2612-005,한빛식자재유통,2026-12-05,CKN-10K,냉동 닭정육 10kg,12,68000,816000,반품 1박스 미차감
ST-2612-106,PO-2612-006,한빛식자재유통,2026-12-06,PPR-500,일회용 탕용기 500개입,10,42000,420000,정상
ST-2612-106-DUP,PO-2612-006,한빛식자재유통,2026-12-06,PPR-500,일회용 탕용기 500개입,10,42000,420000,중복 청구 오류
ST-2612-107,PO-2612-007,한빛식자재유통,2026-12-07,RIC-20K,국내산 쌀 20kg,40,49000,1960000,실입고 38포 대비 40포 청구
ST-2612-108,PO-2612-008,한빛식자재유통,2026-12-08,CHS-02K,모짜렐라 치즈 2kg,18,18500,333000,정상
ST-2612-110,PO-2612-010,한빛식자재유통,2026-12-10,SES-01L,참기름 1.8L,10,27000,270000,정상`;

const SAMPLE_RET = `반품번호,발주번호,품목코드,품목명,반품수량,반품단가,반품금액,반영여부,사유
RT-2612-01,PO-2612-005,CKN-10K,냉동 닭정육 10kg,1,68000,68000,미반영,박스 파손 회수
RT-2612-02,PO-2612-007,RIC-20K,국내산 쌀 20kg,2,49000,98000,미반영,2포 결품 미입고`;

const state = {
  po: [],
  stmt: [],
  ret: [],
  results: [],
  filter: "ALL",
  portalStatus: "pending",
  auditLogs: [],
  totals: { billed: 0, diff: 0, adjusted: 0, issues: 0 },
};

function parseCSV(text) {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const cols = line.split(",").map((c) => c.trim());
    const row = {};
    headers.forEach((h, i) => {
      row[h] = cols[i] ?? "";
    });
    return row;
  });
}

function fmtKRW(n) {
  return `${Number(n || 0).toLocaleString("ko-KR")}원`;
}

function addAudit(type, message) {
  const now = new Date().toISOString().replace("T", " ").slice(0, 19);
  state.auditLogs.unshift({ time: now, type, message });
  renderAudit();
}

function renderAudit() {
  const list = document.getElementById("audit-log-list");
  if (!state.auditLogs.length) {
    list.innerHTML = `<li class="audit-empty">아직 실행된 대조 기록이 없습니다.</li>`;
    return;
  }
  list.innerHTML = state.auditLogs
    .map(
      (log) =>
        `<li><span class="audit-time">[${log.time}]</span> <strong>${log.type}</strong> · ${log.message}</li>`
    )
    .join("");
}

function updateButtons() {
  const ready = state.po.length > 0 && state.stmt.length > 0;
  document.getElementById("btn-run-reconcile").disabled = !ready;
}

function loadFileInput(inputId, statusId, key) {
  document.getElementById(inputId).addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const rows = parseCSV(String(reader.result || ""));
        state[key] = rows;
        document.getElementById(statusId).textContent = `${file.name} (${rows.length}건 로드)`;
        addAudit("파일 로드", `${key.toUpperCase()} 파일 ${file.name} (${rows.length}건)`);
        updateButtons();
      } catch (err) {
        document.getElementById(statusId).textContent = `파싱 오류: ${err.message}`;
        addAudit("오류", `${file.name} 파싱 실패`);
      }
    };
    reader.readAsText(file, "UTF-8");
  });
}

function runReconciliation() {
  const results = [];
  const poMap = new Map();
  state.po.forEach((p) => poMap.set(`${p["발주번호"]}::${p["품목코드"]}`, p));

  const retMap = new Map();
  state.ret.forEach((r) => {
    const k = `${r["발주번호"]}::${r["품목코드"]}`;
    const prev = retMap.get(k) || { qty: 0, amount: 0, reasons: [] };
    if (r["반영여부"] !== "반영") {
      prev.qty += Number(r["반품수량"] || 0);
      prev.amount += Number(r["반품금액"] || 0);
      prev.reasons.push(`${r["반품번호"]}(${r["사유"]})`);
    }
    retMap.set(k, prev);
  });

  const seenKeys = new Set();
  let totalBilled = 0;
  let totalDiff = 0;
  let totalAdjusted = 0;
  let issueCount = 0;

  state.stmt.forEach((s, idx) => {
    const key = `${s["발주번호"]}::${s["품목코드"]}`;
    const stmtQty = Number(s["수량"] || 0);
    const stmtPrice = Number(s["청구단가"] || 0);
    const stmtAmt = Number(s["청구금액"] || stmtQty * stmtPrice);
    totalBilled += stmtAmt;

    // 1. Duplicate check
    if (seenKeys.has(key)) {
      const diff = -stmtAmt;
      totalDiff += diff;
      issueCount += 1;
      results.push({
        id: `row-${idx}`,
        category: "ISSUE",
        tag: "중복 청구",
        tagClass: "tag-err",
        refNo: `${s["발주번호"]} / ${s["명세서번호"]}`,
        item: `${s["품목코드"]} · ${s["품목명"]}`,
        expectedText: "0 (이미 청구됨)",
        billedText: `${stmtQty} × ${fmtKRW(stmtPrice)} = ${fmtKRW(stmtAmt)}`,
        diff,
        adjustedAmt: 0,
        note: "동일 발주번호·품목코드가 중복 청구됨 → 전액 차감 대상",
        aliasPending: false,
      });
      return;
    }
    seenKeys.add(key);

    const po = poMap.get(key);
    if (!po) {
      issueCount += 1;
      results.push({
        id: `row-${idx}`,
        category: "HOLD",
        tag: "발주 미매칭",
        tagClass: "tag-hold",
        refNo: `${s["발주번호"]} / ${s["명세서번호"]}`,
        item: `${s["품목코드"]} · ${s["품목명"]}`,
        expectedText: "발주서 없음",
        billedText: fmtKRW(stmtAmt),
        diff: 0,
        adjustedAmt: stmtAmt,
        note: "대응 발주서가 없어 자동 확정 불가 — 담당자 확인 필요",
        aliasPending: false,
      });
      totalAdjusted += stmtAmt;
      return;
    }

    const poQty = Number(po["수량"] || 0);
    const poPrice = Number(po["계약단가"] || 0);
    const ret = retMap.get(key) || { qty: 0, amount: 0, reasons: [] };
    const netQty = poQty - ret.qty;
    const expectedAmt = netQty * poPrice;
    const diff = expectedAmt - stmtAmt;
    const nameDiff = po["품목명"] !== s["품목명"];

    if (diff !== 0) {
      issueCount += 1;
      const reasons = [];
      if (stmtPrice !== poPrice) reasons.push(`단가 불일치(계약 ${fmtKRW(poPrice)} vs 청구 ${fmtKRW(stmtPrice)})`);
      if (ret.qty > 0) reasons.push(`반품·결품 미반영(-${ret.qty}개: ${ret.reasons.join(", ")})`);
      else if (stmtQty !== poQty) reasons.push(`수량 불일치(발주 ${poQty} vs 청구 ${stmtQty})`);

      totalDiff += diff;
      totalAdjusted += expectedAmt;
      results.push({
        id: `row-${idx}`,
        category: "ISSUE",
        tag: ret.qty > 0 ? "반품·결품 미차감" : "단가/수량 차이",
        tagClass: "tag-err",
        refNo: `${s["발주번호"]} / ${s["명세서번호"]}`,
        item: `${s["품목코드"]} · ${s["품목명"]}`,
        expectedText: `${netQty} × ${fmtKRW(poPrice)} = ${fmtKRW(expectedAmt)}`,
        billedText: `${stmtQty} × ${fmtKRW(stmtPrice)} = ${fmtKRW(stmtAmt)}`,
        diff,
        adjustedAmt: expectedAmt,
        note: reasons.join(" / "),
        aliasPending: false,
      });
    } else if (nameDiff) {
      issueCount += 1;
      totalAdjusted += expectedAmt;
      results.push({
        id: `row-${idx}`,
        category: "HOLD",
        tag: "품목명 확인 보류",
        tagClass: "tag-hold",
        refNo: `${s["발주번호"]} / ${s["명세서번호"]}`,
        item: `${s["품목코드"]} · 명세서:${s["품목명"]} / 발주:${po["품목명"]}`,
        expectedText: `${netQty} × ${fmtKRW(poPrice)} = ${fmtKRW(expectedAmt)}`,
        billedText: `${stmtQty} × ${fmtKRW(stmtPrice)} = ${fmtKRW(stmtAmt)}`,
        diff: 0,
        adjustedAmt: expectedAmt,
        note: "코드·금액은 일치하나 품목명이 달라 임의 확정하지 않고 보류",
        aliasPending: true,
      });
    } else {
      totalAdjusted += expectedAmt;
      results.push({
        id: `row-${idx}`,
        category: "MATCH",
        tag: "정상 일치",
        tagClass: "tag-ok",
        refNo: `${s["발주번호"]} / ${s["명세서번호"]}`,
        item: `${s["품목코드"]} · ${s["품목명"]}`,
        expectedText: `${netQty} × ${fmtKRW(poPrice)} = ${fmtKRW(expectedAmt)}`,
        billedText: `${stmtQty} × ${fmtKRW(stmtPrice)} = ${fmtKRW(stmtAmt)}`,
        diff: 0,
        adjustedAmt: expectedAmt,
        note: "발주·명세서·반품 3자 일치",
        aliasPending: false,
      });
    }
  });

  // Check missing POs not in statements
  state.po.forEach((p, idx) => {
    const key = `${p["발주번호"]}::${p["품목코드"]}`;
    if (!seenKeys.has(key)) {
      issueCount += 1;
      results.push({
        id: `missing-${idx}`,
        category: "HOLD",
        tag: "명세서 누락",
        tagClass: "tag-hold",
        refNo: `${p["발주번호"]} / 미청구`,
        item: `${p["품목코드"]} · ${p["품목명"]}`,
        expectedText: `${p["수량"]} × ${fmtKRW(p["계약단가"])} = ${fmtKRW(p["공급가액"])}`,
        billedText: "0원 (누락)",
        diff: 0,
        adjustedAmt: 0,
        note: "발주 내역이 이번 달 거래명세서에 포함되지 않음 (이월 여부 확인 필요)",
        aliasPending: false,
      });
    }
  });

  state.results = results;
  state.totals = { billed: totalBilled, diff: totalDiff, adjusted: totalAdjusted, issues: issueCount };

  renderKPIs();
  renderTable();
  renderPortal();
  document.getElementById("btn-export-csv").disabled = false;
  document.getElementById("btn-partner-approve").disabled = false;
  document.getElementById("btn-partner-dispute").disabled = false;

  addAudit(
    "3자 대조 완료",
    `명세서 ${state.stmt.length}건 대조 → 청구 ${fmtKRW(totalBilled)}, 조정 차액 ${fmtKRW(totalDiff)}, 확인 필요 ${issueCount}건`
  );
}

function renderKPIs() {
  const strip = document.getElementById("kpi-strip");
  strip.classList.remove("hidden");
  document.getElementById("kpi-billed").textContent = fmtKRW(state.totals.billed);
  document.getElementById("kpi-diff").textContent = fmtKRW(state.totals.diff);
  document.getElementById("kpi-adjusted").textContent = fmtKRW(state.totals.adjusted);
  document.getElementById("kpi-issues").textContent = `${state.totals.issues}건`;
}

function renderTable() {
  const tbody = document.getElementById("result-tbody");
  const filtered = state.results.filter((r) => state.filter === "ALL" || r.category === state.filter);
  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty-cell">해당 조건의 항목이 없습니다.</td></tr>`;
    return;
  }
  tbody.innerHTML = filtered
    .map((r) => {
      const actionBtn = r.aliasPending
        ? `<br><button class="inline-btn" data-alias-id="${r.id}">동일 품목 별칭 승인</button>`
        : "";
      return `
      <tr>
        <td><span class="tag ${r.tagClass}">${r.tag}</span></td>
        <td>${r.refNo}</td>
        <td>${r.item}</td>
        <td class="num">${r.expectedText}</td>
        <td class="num">${r.billedText}</td>
        <td class="num ${r.diff !== 0 ? "danger" : ""}">${r.diff === 0 ? "-" : fmtKRW(r.diff)}</td>
        <td>${r.note}${actionBtn}</td>
      </tr>`;
    })
    .join("");

  tbody.querySelectorAll("[data-alias-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = state.results.find((x) => x.id === btn.dataset.aliasId);
      if (!target) return;
      target.category = "MATCH";
      target.tag = "정상(별칭승인)";
      target.tagClass = "tag-ok";
      target.aliasPending = false;
      target.note = "담당자 별칭 승인으로 정상 처리됨";
      state.totals.issues = Math.max(0, state.totals.issues - 1);
      renderKPIs();
      renderTable();
      renderPortal();
      addAudit("별칭 승인", `${target.refNo} (${target.item}) 동일 품목 확정`);
    });
  });
}

function renderPortal() {
  document.getElementById("p-billed").textContent = fmtKRW(state.totals.billed);
  document.getElementById("p-diff").textContent = fmtKRW(state.totals.diff);
  const vatIncluded = Math.round(state.totals.adjusted * 1.1);
  document.getElementById("p-final").textContent = `${fmtKRW(state.totals.adjusted)} / VAT포함 ${fmtKRW(vatIncluded)}`;

  const issues = state.results.filter((r) => r.category !== "MATCH");
  const container = document.getElementById("portal-issues-list");
  if (!issues.length) {
    container.innerHTML = `<p class="empty-cell">조정 또는 확인이 필요한 항목이 없습니다. 바로 확정하실 수 있습니다.</p>`;
    return;
  }
  container.innerHTML = issues
    .map(
      (i) => `
      <div class="portal-issue-item">
        <div>
          <span class="tag ${i.tagClass}">${i.tag}</span>
          <strong>${i.refNo}</strong> · ${i.item}
          <div class="hint" style="margin:4px 0 0">${i.note}</div>
        </div>
        <div class="num ${i.diff !== 0 ? "danger" : ""}"><strong>${i.diff === 0 ? "확인 필요" : fmtKRW(i.diff)}</strong></div>
      </div>`
    )
    .join("");
}

function exportCSV() {
  const header = "발주/명세서번호,품목,상태,차액,확정공급가액,검증메모\n";
  const rows = state.results
    .map((r) => `"${r.refNo}","${r.item}","${r.tag}",${r.diff},${r.adjustedAmt},"${r.note}"`)
    .join("\n");
  const blob = new Blob(["\uFEFF" + header + rows], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "daejolink_confirmed_settlement.csv";
  a.click();
  URL.revokeObjectURL(url);
  addAudit("CSV 내보내기", "확정 정산 요약 CSV 다운로드 완료");
}

// Init tabs
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
  });
});

// Init filters
document.querySelectorAll("#filter-pills .pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    document.querySelectorAll("#filter-pills .pill").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    state.filter = pill.dataset.filter;
    renderTable();
  });
});

document.getElementById("btn-load-sample").addEventListener("click", () => {
  state.po = parseCSV(SAMPLE_PO);
  state.stmt = parseCSV(SAMPLE_STMT);
  state.ret = parseCSV(SAMPLE_RET);
  document.getElementById("status-po").textContent = `샘플 발주서 (${state.po.length}건)`;
  document.getElementById("status-stmt").textContent = `샘플 거래명세서 (${state.stmt.length}건)`;
  document.getElementById("status-ret").textContent = `샘플 반품·결품 (${state.ret.length}건)`;
  updateButtons();
  addAudit("샘플 로드", "한빛식자재유통 12월 샘플 3종 로드 완료");
});

document.getElementById("btn-run-reconcile").addEventListener("click", runReconciliation);
document.getElementById("btn-export-csv").addEventListener("click", exportCSV);

document.getElementById("btn-partner-approve").addEventListener("click", () => {
  const name = document.getElementById("partner-name").value.trim() || "거래처 담당자(미기재)";
  const badge = document.getElementById("portal-status-badge");
  badge.className = "status-pill approved";
  badge.textContent = "정산 확정 완료";
  const checksum = `DL-${Math.abs(state.totals.adjusted).toString(36).toUpperCase()}-${Date.now().toString(36).slice(-4).toUpperCase()}`;
  addAudit("거래처 정산 확정", `${name} 확정 승인 · 공급가액 ${fmtKRW(state.totals.adjusted)} · 확인코드 ${checksum}`);
});

document.getElementById("btn-partner-dispute").addEventListener("click", () => {
  const name = document.getElementById("partner-name").value.trim() || "거래처 담당자(미기재)";
  const comment = document.getElementById("dispute-comment").value.trim() || "차액 재확인 요청";
  const badge = document.getElementById("portal-status-badge");
  badge.className = "status-pill disputed";
  badge.textContent = "이의 제기(보류)";
  addAudit("거래처 이의 제기", `${name} · 사유: ${comment}`);
});

loadFileInput("file-po", "status-po", "po");
loadFileInput("file-stmt", "status-stmt", "stmt");
loadFileInput("file-ret", "status-ret", "ret");

/* =========================================================
   대조링크 (DaejoLink) — app.js
   정적 페이지에서 실제로 동작하는 3자 대조 + 거래처 확정 링크
   · 파일은 서버로 전송하지 않습니다 (브라우저 메모리에서만 처리)
   ========================================================= */
"use strict";

/* ---------------- Sample data ---------------- */
const SAMPLE = {
  food: {
    partner: "한빛식자재유통",
    month: "2026년 12월",
    po: `발주번호,거래처명,거래일,품목코드,품목명,수량,계약단가,공급가액,비고
PO-2612-001,한빛식자재유통,2026-12-01,OIL-18L,대두유 18L,20,38000,760000,정상 발주
PO-2612-002,한빛식자재유통,2026-12-02,FLR-20K,중력분 밀가루 20kg,30,24500,735000,정상 발주
PO-2612-003,한빛식자재유통,2026-12-03,SAU-10K,양조간장 10L,15,19000,285000,단가 인상 전 계약단가 적용
PO-2612-004,한빛식자재유통,2026-12-04,SUG-15K,백설탕 15kg,25,21000,525000,정상 발주
PO-2612-005,한빛식자재유통,2026-12-05,CKN-10K,냉동 닭정육 10kg,12,68000,816000,1박스 파손 반품 예정
PO-2612-006,한빛식자재유통,2026-12-06,PPR-500,일회용 탕용기 500개입,10,42000,420000,정상 발주
PO-2612-007,한빛식자재유통,2026-12-07,RIC-20K,국내산 쌀 20kg,40,49000,1960000,2포 결품으로 38포만 실입고
PO-2612-008,한빛식자재유통,2026-12-08,CHS-02K,모짜렐라 치즈 2kg,18,18500,333000,정상 발주
PO-2612-009,한빛식자재유통,2026-12-09,GAR-05K,국내산 다진마늘 5kg,8,31000,248000,명세서 누락 테스트용
PO-2612-010,한빛식자재유통,2026-12-10,SES-01L,참기름 1.8L,10,27000,270000,정상 발주`,
    stmt: `명세서번호,발주번호,거래처명,거래일,품목코드,품목명,수량,청구단가,청구금액,비고
ST-2612-101,PO-2612-001,한빛식자재유통,2026-12-01,OIL-18L,식용유 18L(말통),20,38000,760000,품목명 별칭 표기
ST-2612-102,PO-2612-002,한빛식자재유통,2026-12-02,FLR-20K,중력분 밀가루 20kg,30,24500,735000,정상
ST-2612-103,PO-2612-003,한빛식자재유통,2026-12-03,SAU-10K,양조간장 10L,15,21000,315000,단가 차이(+2000원/개)
ST-2612-104,PO-2612-004,한빛식자재유통,2026-12-04,SUG-15K,백설탕 15kg,25,21000,525000,정상
ST-2612-105,PO-2612-005,한빛식자재유통,2026-12-05,CKN-10K,냉동 닭정육 10kg,12,68000,816000,반품 1박스 미차감
ST-2612-106,PO-2612-006,한빛식자재유통,2026-12-06,PPR-500,일회용 탕용기 500개입,10,42000,420000,정상
ST-2612-106-DUP,PO-2612-006,한빛식자재유통,2026-12-06,PPR-500,일회용 탕용기 500개입,10,42000,420000,중복 청구 오류
ST-2612-107,PO-2612-007,한빛식자재유통,2026-12-07,RIC-20K,국내산 쌀 20kg,40,49000,1960000,실입고 38포 대비 40포 청구
ST-2612-108,PO-2612-008,한빛식자재유통,2026-12-08,CHS-02K,모짜렐라 치즈 2kg,18,18500,333000,정상
ST-2612-110,PO-2612-010,한빛식자재유통,2026-12-10,SES-01L,참기름 1.8L,10,27000,270000,정상`,
    ret: `반품번호,발주번호,품목코드,품목명,반품수량,반품단가,반품금액,반영여부,사유
RT-2612-01,PO-2612-005,CKN-10K,냉동 닭정육 10kg,1,68000,68000,미반영,박스 파손 회수
RT-2612-02,PO-2612-007,RIC-20K,국내산 쌀 20kg,2,49000,98000,미반영,2포 결품 미입고`,
  },
  cosmetic: {
    partner: "루미에르코스메틱",
    month: "2026년 12월",
    /* 이카운트/자체 양식처럼 열 이름과 순서가 다른 파일 */
    po: `주문일자,주문번호,거래처,품번,품명,주문수량,단가,금액
2026-12-01,CM-1201,루미에르코스메틱,SER-30,히알루론 세럼 30ml,20,24000,480000
2026-12-02,CM-1202,루미에르코스메틱,CRM-50,수분 크림 50ml,15,18000,270000
2026-12-03,CM-1203,루미에르코스메틱,TNR-200,토너 200ml,30,12000,360000
2026-12-04,CM-1204,루미에르코스메틱,MSK-10,마스크팩 10매입,100,3200,320000
2026-12-05,CM-1205,루미에르코스메틱,AMP-7,앰플 7ml,24,32000,768000
2026-12-06,CM-1206,루미에르코스메틱,PAD-60,클렌징 패드 60매,40,9500,380000
2026-12-07,CM-1207,루미에르코스메틱,LIP-05,립밤 5g,50,4800,240000
2026-12-08,CM-1208,루미에르코스메틱,SUN-50,선크림 50ml,25,14000,350000`,
    stmt: `전표번호,주문번호,일자,품번,품명,수량,판매단가,합계
SL-88001,CM-1201,2026-12-01,SER-30,히알루론산 세럼 30mL,20,24000,480000
SL-88002,CM-1202,2026-12-02,CRM-50,수분 크림 50ml,15,19500,292500
SL-88003,CM-1203,2026-12-03,TNR-200,토너 200ml,30,12000,360000
SL-88004,CM-1204,2026-12-04,MSK-10,마스크팩 10매입,100,3200,320000
SL-88005,CM-1205,2026-12-05,AMP-7,앰플 7ml,24,32000,768000
SL-88005R,CM-1205,2026-12-05,AMP-7,앰플 7ml,24,32000,768000
SL-88006,CM-1206,2026-12-06,PAD-60,클렌징 패드 60매,40,9500,380000
SL-88008,CM-1208,2026-12-08,SUN-50,선크림 50ml,25,14000,350000`,
    ret: `처리번호,주문번호,품번,수량,단가,금액,처리여부,사유
RT-5501,CM-1203,TNR-200,2,12000,24000,미반영,용기 파손 반품`,
  },
};

/* ---------------- State ---------------- */
const state = {
  files: {
    po: { rows: [], headers: [], map: {}, name: "", error: "", missing: [] },
    stmt: { rows: [], headers: [], map: {}, name: "", error: "", missing: [] },
    ret: { rows: [], headers: [], map: {}, name: "", error: "", missing: [] },
  },
  results: [],
  filter: "ALL",
  totals: { billed: 0, diff: 0, adjusted: 0, issues: 0, holds: 0, lines: 0 },
  receiptStatus: "pending",
  auditLogs: [],
  partner: "",
  month: "",
  shareId: "",
  shareUrl: "",
  truncatedTotal: 0,
  portalOnly: false,
};

const LS = {
  map: (k) => `dl.mapping.${k}.v2`,
  alias: "dl.alias.v2",
  receipt: (id) => `dl.receipt.${id}.v2`,
};

/* ---------------- Small helpers ---------------- */
const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const won = (n) => `${Math.round(Number(n) || 0).toLocaleString("ko-KR")}원`;
/* 큰 금액은 숫자와 단위를 나눠 그립니다 (숫자는 크게, '원·건'은 작게 — 재무 대시보드 공통 표기) */
const wonHTML = (n) => `${Math.round(Number(n) || 0).toLocaleString("ko-KR")}<span class="unit">원</span>`;
const countHTML = (n) => `${Number(n) || 0}<span class="unit">건</span>`;
const num = (v) => {
  if (v == null) return 0;
  const cleaned = String(v).replace(/[,\s₩원]/g, "").replace(/^\((.+)\)$/, "-$1");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
};
const pad2 = (n) => String(n).padStart(2, "0");
const stamp = (d = new Date()) =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;

let toastTimer = null;
function toast(msg) {
  const el = $("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}

class FileError extends Error {}

/* ---------------- CSV / delimited text ---------------- */
function parseDelimited(text) {
  const src = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const firstLine = src.split("\n", 1)[0] || "";
  const counts = [
    [",", (firstLine.match(/,/g) || []).length],
    ["\t", (firstLine.match(/\t/g) || []).length],
    [";", (firstLine.match(/;/g) || []).length],
  ].sort((a, b) => b[1] - a[1]);
  const delim = counts[0][1] > 0 ? counts[0][0] : ",";

  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') { cell += '"'; i++; }
        else inQuotes = false;
      } else cell += ch;
      continue;
    }
    if (ch === '"') { inQuotes = true; continue; }
    if (ch === delim) { row.push(cell); cell = ""; continue; }
    if (ch === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; continue; }
    cell += ch;
  }
  row.push(cell);
  rows.push(row);
  return matrixToTable(rows);
}

function colIndex(letters) {
  let n = 0;
  for (let i = 0; i < letters.length; i++) n = n * 26 + (letters.charCodeAt(i) - 64);
  return n - 1;
}

function matrixToTable(matrix) {
  const nonEmpty = (r) => r.filter((c) => String(c).trim() !== "").length;
  let headerIdx = matrix.findIndex((r) => nonEmpty(r) >= 2);
  if (headerIdx < 0) headerIdx = 0;

  const rawHeaders = matrix[headerIdx].map((h) => String(h ?? "").trim());
  const seen = new Map();
  const headers = rawHeaders.map((h, i) => {
    let name = h || `열${i + 1}`;
    if (seen.has(name)) {
      const c = seen.get(name) + 1;
      seen.set(name, c);
      name = `${name}_${c}`;
    } else seen.set(name, 0);
    return name;
  });

  const rows = [];
  for (let i = headerIdx + 1; i < matrix.length; i++) {
    const r = matrix[i];
    if (!r || nonEmpty(r) === 0) continue;
    const obj = {};
    headers.forEach((h, ci) => { obj[h] = String(r[ci] ?? "").trim(); });
    rows.push(obj);
  }
  return { headers, rows };
}

/* ---------------- XLSX reader (zip + deflate-raw, no dependency) ---------------- */
async function parseXlsx(buffer) {
  const u8 = new Uint8Array(buffer);
  const dv = new DataView(buffer);
  let eocd = -1;
  const stop = Math.max(0, u8.length - 66000);
  for (let i = u8.length - 22; i >= stop; i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new FileError("엑셀 파일 구조를 읽지 못했습니다. .xlsx로 저장한 파일인지 확인해 주세요.");

  const count = dv.getUint16(eocd + 10, true);
  let off = dv.getUint32(eocd + 16, true);
  const entries = {};
  for (let i = 0; i < count; i++) {
    if (off + 46 > u8.length || dv.getUint32(off, true) !== 0x02014b50) break;
    const method = dv.getUint16(off + 10, true);
    const compSize = dv.getUint32(off + 20, true);
    const nameLen = dv.getUint16(off + 28, true);
    const extraLen = dv.getUint16(off + 30, true);
    const commentLen = dv.getUint16(off + 32, true);
    const localOff = dv.getUint32(off + 42, true);
    const name = new TextDecoder("utf-8").decode(u8.subarray(off + 46, off + 46 + nameLen));
    entries[name] = { method, compSize, localOff };
    off += 46 + nameLen + extraLen + commentLen;
  }

  const inflate = async (data) => {
    if (typeof DecompressionStream === "undefined") {
      throw new FileError("이 브라우저에서는 엑셀 파일을 직접 열 수 없습니다. 엑셀에서 CSV로 저장해 올려 주세요.");
    }
    const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  };

  const get = async (name) => {
    const e = entries[name];
    if (!e) return null;
    const lo = e.localOff;
    const nameLen = dv.getUint16(lo + 26, true);
    const extraLen = dv.getUint16(lo + 28, true);
    const start = lo + 30 + nameLen + extraLen;
    const data = u8.subarray(start, start + e.compSize);
    if (e.method === 0) return data;
    if (e.method !== 8) throw new FileError("지원하지 않는 압축 방식입니다. 엑셀에서 .xlsx로 다시 저장해 주세요.");
    return inflate(data);
  };

  const sheetNames = Object.keys(entries)
    .filter((n) => /^xl\/worksheets\/sheet\d+\.xml$/.test(n))
    .sort((a, b) => {
      const na = Number(a.match(/sheet(\d+)/)[1]);
      const nb = Number(b.match(/sheet(\d+)/)[1]);
      return na - nb;
    });
  if (!sheetNames.length) throw new FileError("엑셀 파일에서 시트를 찾지 못했습니다.");

  const shared = [];
  const ssBuf = await get("xl/sharedStrings.xml");
  if (ssBuf) {
    const xml = new DOMParser().parseFromString(new TextDecoder("utf-8").decode(ssBuf), "application/xml");
    xml.querySelectorAll("si").forEach((si) => {
      let s = "";
      si.querySelectorAll("t").forEach((t) => { s += t.textContent || ""; });
      shared.push(s);
    });
  }

  const sheetBuf = await get(sheetNames[0]);
  if (!sheetBuf) throw new FileError("엑셀 시트를 읽지 못했습니다.");
  const sheet = new DOMParser().parseFromString(new TextDecoder("utf-8").decode(sheetBuf), "application/xml");

  const matrix = [];
  sheet.querySelectorAll("sheetData > row").forEach((rowEl) => {
    const arr = [];
    rowEl.querySelectorAll("c").forEach((c) => {
      const ref = c.getAttribute("r") || "";
      const letters = ref.replace(/[0-9]/g, "");
      const col = letters ? colIndex(letters) : arr.length;
      const type = c.getAttribute("t");
      let val = "";
      if (type === "inlineStr") {
        c.querySelectorAll("is t").forEach((t) => { val += t.textContent || ""; });
      } else {
        const v = c.querySelector("v");
        if (v) {
          const raw = v.textContent || "";
          val = type === "s" ? shared[Number(raw)] ?? "" : raw;
        }
      }
      arr[col] = val;
    });
    matrix.push(Array.from(arr, (x) => (x === undefined ? "" : x)));
  });

  if (!matrix.length) throw new FileError("시트에 데이터가 없습니다.");
  return matrixToTable(matrix);
}

async function readAnyFile(file) {
  const name = (file.name || "").toLowerCase();
  const buf = await file.arrayBuffer();
  if (name.endsWith(".xlsx") || name.endsWith(".xlsm")) return parseXlsx(buf);
  if (name.endsWith(".xls")) {
    throw new FileError("구형 .xls 형식은 열 수 없습니다. 엑셀에서 [다른 이름으로 저장 → .xlsx]로 저장해 올려 주세요.");
  }
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(buf);
  } catch (e) {
    try { text = new TextDecoder("euc-kr").decode(buf); }
    catch (e2) { text = new TextDecoder("utf-8").decode(buf); }
  }
  if (!text.trim()) throw new FileError("파일이 비어 있습니다.");
  return parseDelimited(text);
}

/* ---------------- Column mapping ---------------- */
const FIELDS = {
  po: [
    { key: "poNo", label: "발주번호", req: true, syn: ["발주번호", "발주 번호", "발주서번호", "주문번호", "주문 번호", "오더번호", "PO번호", "PO NO", "전표번호"] },
    { key: "code", label: "품목코드", req: true, syn: ["품목코드", "품목 코드", "상품코드", "제품코드", "품번", "품목번호", "코드", "ITEM CODE", "SKU"] },
    { key: "name", label: "품목명", req: true, syn: ["품목명", "품목", "상품명", "제품명", "품명", "ITEM", "DESCRIPTION"] },
    { key: "qty", label: "수량", req: true, syn: ["수량", "발주수량", "주문수량", "수량(개)", "QTY", "QUANTITY"] },
    { key: "price", label: "계약단가", req: true, syn: ["계약단가", "단가", "공급단가", "매입단가", "UNIT PRICE", "PRICE"] },
    { key: "amount", label: "공급가액", req: false, syn: ["공급가액", "금액", "합계", "발주금액", "AMOUNT", "TOTAL"] },
    { key: "partner", label: "거래처명", req: false, syn: ["거래처명", "거래처", "업체명", "납품처", "고객사", "CUSTOMER"] },
  ],
  stmt: [
    { key: "stmtNo", label: "명세서번호", req: true, syn: ["명세서번호", "명세서 번호", "거래명세서번호", "전표번호", "계산서번호", "번호"] },
    { key: "poNo", label: "발주번호", req: true, syn: ["발주번호", "주문번호", "주문 번호", "오더번호", "PO번호", "참조번호"] },
    { key: "code", label: "품목코드", req: true, syn: ["품목코드", "상품코드", "제품코드", "품번", "품목번호", "코드", "SKU"] },
    { key: "name", label: "품목명", req: true, syn: ["품목명", "품목", "상품명", "제품명", "품명", "ITEM"] },
    { key: "qty", label: "수량", req: true, syn: ["수량", "청구수량", "판매수량", "QTY", "QUANTITY"] },
    { key: "price", label: "청구단가", req: true, syn: ["청구단가", "판매단가", "단가", "공급단가", "UNIT PRICE", "PRICE"] },
    { key: "amount", label: "청구금액", req: false, syn: ["청구금액", "금액", "합계", "공급가액", "AMOUNT", "TOTAL"] },
    { key: "partner", label: "거래처명", req: false, syn: ["거래처명", "거래처", "업체명", "고객사"] },
  ],
  ret: [
    { key: "retNo", label: "반품번호", req: false, syn: ["반품번호", "처리번호", "반품 번호", "번호", "전표번호"] },
    { key: "poNo", label: "발주번호", req: true, syn: ["발주번호", "주문번호", "오더번호", "PO번호", "원주문번호"] },
    { key: "code", label: "품목코드", req: true, syn: ["품목코드", "상품코드", "품번", "품목번호", "코드"] },
    { key: "name", label: "품목명", req: false, syn: ["품목명", "품목", "상품명", "품명"] },
    { key: "qty", label: "반품수량", req: true, syn: ["반품수량", "수량", "반품 수량", "결품수량", "QTY"] },
    { key: "price", label: "반품단가", req: false, syn: ["반품단가", "단가", "공급단가", "PRICE"] },
    { key: "amount", label: "반품금액", req: false, syn: ["반품금액", "금액", "합계", "AMOUNT"] },
    { key: "reflect", label: "반영여부", req: false, syn: ["반영여부", "반영 여부", "처리여부", "반영", "상태"] },
  ],
};

const norm = (s) => String(s || "").toLowerCase().replace(/[\s_\-()[\]{}./]/g, "");

function autoMap(fieldDefs, headers) {
  const used = new Set();
  const map = {};
  fieldDefs.forEach((f) => {
    const target = f.syn.map(norm);
    let found = headers.find((h) => !used.has(h) && target.includes(norm(h)));
    if (!found) {
      found = headers.find((h) => {
        if (used.has(h)) return false;
        const nh = norm(h);
        return target.some((t) => t.length > 1 && (nh.includes(t) || t.includes(nh)));
      });
    }
    if (found) { map[f.key] = found; used.add(found); }
  });
  return map;
}

function loadSavedMap(kind) {
  try {
    const raw = localStorage.getItem(LS.map(kind));
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}
function saveMap(kind) {
  try { localStorage.setItem(LS.map(kind), JSON.stringify(state.files[kind].map)); } catch (e) { /* private mode */ }
}

function renderMapping(kind) {
  const f = state.files[kind];
  const grid = $(`map-grid-${kind}`);
  if (!grid) return;
  const toggle = document.querySelector(`[data-map-toggle="${kind}"]`);
  if (!f.headers.length) {
    if (toggle) toggle.hidden = true;
    grid.innerHTML = "";
    return;
  }
  if (toggle) toggle.hidden = false;

  grid.innerHTML = FIELDS[kind]
    .map((fd) => {
      const sel = f.map[fd.key] || "";
      const missing = fd.req && !sel;
      return `<div class="map-field">
        <label for="map-${kind}-${fd.key}">${esc(fd.label)}${fd.req ? " *" : ""}</label>
        <select id="map-${kind}-${fd.key}" data-kind="${kind}" data-key="${fd.key}" class="${missing ? "missing" : ""}">
          <option value="">— 선택 안 함 —</option>
          ${f.headers
            .map((h) => `<option value="${esc(h)}"${h === sel ? " selected" : ""}>${esc(h)}</option>`)
            .join("")}
        </select>
      </div>`;
    })
    .join("");

  grid.querySelectorAll("select").forEach((selEl) => {
    selEl.addEventListener("change", () => {
      const k = selEl.dataset.kind;
      const key = selEl.dataset.key;
      if (selEl.value) state.files[k].map[key] = selEl.value;
      else delete state.files[k].map[key];
      saveMap(k);
      validateFiles();
      renderMapping(k);
      if (state.results.length) toast("열 매핑을 바꿨습니다. [3자 대조 실행]을 다시 눌러 주세요.");
    });
  });
}

function validateFiles() {
  ["po", "stmt", "ret"].forEach((kind) => {
    const f = state.files[kind];
    f.missing = FIELDS[kind].filter((fd) => fd.req && !f.map[fd.key]).map((fd) => fd.label);
  });
  const po = state.files.po;
  const stmt = state.files.stmt;
  const ready = po.rows.length > 0 && stmt.rows.length > 0 && po.missing.length === 0 && stmt.missing.length === 0;
  const btn = $("btn-run-reconcile");
  if (btn) btn.disabled = !ready;

  const info = $("tb-info");
  if (info) {
    const parts = [];
    if (po.rows.length) parts.push(`발주 ${po.rows.length}건`);
    if (stmt.rows.length) parts.push(`명세서 ${stmt.rows.length}건`);
    if (state.files.ret.rows.length) parts.push(`반품 ${state.files.ret.rows.length}건`);
    const miss = [...po.missing, ...stmt.missing];
    if (miss.length) {
      info.innerHTML = `<span style="color:var(--danger);font-weight:700">필수 열을 지정해 주세요: ${esc([...new Set(miss)].join(", "))}</span>`;
    } else if (parts.length) {
      info.innerHTML = `불러온 파일 · <b>${esc(parts.join(" · "))}</b>`;
    } else {
      info.textContent = "샘플을 불러오면 바로 대조할 수 있습니다.";
    }
  }
  updateStatusText(kindOfLoaded());
}

function kindOfLoaded() { return null; }

function updateStatusText() {
  ["po", "stmt", "ret"].forEach((kind) => {
    const f = state.files[kind];
    const el = $(`status-${kind}`);
    const drop = $(`drop-${kind}`);
    if (!el) return;
    if (f.error) {
      el.className = "file-status err";
      el.innerHTML = `<span class="fs-dot" aria-hidden="true"></span>${esc(f.error)}`;
      if (drop) drop.classList.remove("is-loaded");
      return;
    }
    if (f.name) {
      el.className = "file-status ok";
      const cols = f.headers.length;
      const m = f.missing.length ? ` · <span style="color:var(--warn)">${esc(f.missing.join(", "))} 미지정</span>` : "";
      el.innerHTML = `<span class="fs-dot" aria-hidden="true"></span>${esc(f.name)} · ${f.rows.length}행 · 열 ${cols}개${m}`;
      if (drop) drop.classList.add("is-loaded");
      return;
    }
    el.className = "file-status";
    el.innerHTML =
      kind === "ret"
        ? `<span class="fs-dot" aria-hidden="true" style="opacity:.35"></span>선택 사항 · 없으면 생략`
        : `<span class="fs-dot" aria-hidden="true" style="opacity:.35"></span>대기 중`;
  });
}

function applyTable(kind, table, fileName) {
  const f = state.files[kind];
  f.headers = table.headers;
  f.rows = table.rows;
  f.name = fileName;
  f.error = "";

  const saved = loadSavedMap(kind);
  const auto = autoMap(FIELDS[kind], table.headers);
  const merged = {};
  FIELDS[kind].forEach((fd) => {
    if (saved && saved[fd.key] && table.headers.includes(saved[fd.key])) merged[fd.key] = saved[fd.key];
    else if (auto[fd.key]) merged[fd.key] = auto[fd.key];
  });
  f.map = merged;
  saveMap(kind);

  renderMapping(kind);
  validateFiles();
  updateStatusText();

  const miss = f.missing.length ? ` · 미지정: ${f.missing.join(", ")}` : "";
  addAudit("파일 로드", `${fileName} · ${table.rows.length}행${miss}`);
  return miss.length === 0;
}

async function handleFiles(kind, fileList, autoRun) {
  const file = fileList && fileList[0];
  if (!file) return;
  const f = state.files[kind];
  try {
    const table = await readAnyFile(file);
    if (!table.rows.length) throw new FileError("데이터 행이 없습니다. 첫 줄이 제목 행인지 확인해 주세요.");
    applyTable(kind, table, file.name);
    if (f.missing.length) {
      const panel = $(`map-panel-${kind}`);
      if (panel) panel.classList.add("open");
      toast(`${f.missing.join(", ")} 열을 지정해 주세요`);
    } else if (autoRun) {
      runReconciliation();
    }
  } catch (err) {
    f.error = err instanceof FileError ? err.message : "파일을 읽지 못했습니다. 형식을 확인해 주세요.";
    f.name = "";
    f.rows = [];
    f.headers = [];
    f.map = {};
    updateStatusText();
    renderMapping(kind);
    validateFiles();
    addAudit("오류", `${file.name} — ${f.error}`);
    toast(f.error);
  }
}

/* ---------------- Alias memory ---------------- */
function loadAliases() {
  try { return JSON.parse(localStorage.getItem(LS.alias) || "{}"); } catch (e) { return {}; }
}
function saveAliases(obj) {
  try { localStorage.setItem(LS.alias, JSON.stringify(obj)); } catch (e) { /* ignore */ }
}
function aliasKey(code, poName, stmtName) { return `${code}||${norm(poName)}||${norm(stmtName)}`; }

/* ---------------- Reconciliation ---------------- */
function runReconciliation() {
  const po = state.files.po;
  const stmt = state.files.stmt;
  const ret = state.files.ret;
  if (!po.rows.length || !stmt.rows.length) {
    toast("발주서와 거래명세서를 먼저 불러와 주세요");
    return;
  }
  if (po.missing.length || stmt.missing.length) {
    toast("필수 열 매핑을 먼저 지정해 주세요");
    return;
  }

  const aliases = loadAliases();
  const results = [];
  let totalBilled = 0;
  let totalDiff = 0;
  let totalAdjusted = 0;
  let issues = 0;
  let holds = 0;

  const poMap = new Map();
  po.rows.forEach((r) => {
    const key = `${String(r[po.map.poNo] ?? "").trim()}::${String(r[po.map.code] ?? "").trim()}`;
    poMap.set(key, r);
  });
  const retMap = new Map();
  ret.rows.forEach((r) => {
    if (!ret.map.poNo || !ret.map.code || !ret.map.qty) return;
    const reflect = ret.map.reflect ? String(r[ret.map.reflect] ?? "").trim() : "";
    if (/반영\s*완|^y$|^yes$|처리\s*완/i.test(reflect)) return;
    const key = `${String(r[ret.map.poNo] ?? "").trim()}::${String(r[ret.map.code] ?? "").trim()}`;
    const qty = num(r[ret.map.qty]);
    const price = ret.map.price ? num(r[ret.map.price]) : 0;
    const amt = ret.map.amount ? num(r[ret.map.amount]) : qty * price;
    const prev = retMap.get(key) || { qty: 0, amount: 0, notes: [], hasAmount: false };
    prev.qty += qty;
    prev.amount += amt;
    prev.hasAmount = prev.hasAmount || amt > 0;
    const no = ret.map.retNo ? String(r[ret.map.retNo] ?? "") : "";
    const why = (() => {
      const keys = Object.keys(r);
      const reasonKey = keys.find((k) => /사유|비고|메모/.test(k));
      return reasonKey ? String(r[reasonKey] ?? "") : "";
    })();
    prev.notes.push([no, why].filter(Boolean).join(" "));
    retMap.set(key, prev);
  });

  const seen = new Set();
  const partnerNames = new Set();

  stmt.rows.forEach((s, idx) => {
    const poNo = String(s[stmt.map.poNo] ?? "").trim();
    const code = String(s[stmt.map.code] ?? "").trim();
    const name = String(s[stmt.map.name] ?? "").trim();
    const stmtQty = num(s[stmt.map.qty]);
    const stmtPrice = num(s[stmt.map.price]);
    const stmtAmt = stmt.map.amount && String(s[stmt.map.amount] ?? "").trim() !== ""
      ? num(s[stmt.map.amount])
      : stmtQty * stmtPrice;
    if (stmt.map.partner && s[stmt.map.partner]) partnerNames.add(String(s[stmt.map.partner]).trim());

    const key = `${poNo}::${code}`;
    const refNo = `${poNo || "발주번호 없음"} / ${stmt.map.stmtNo ? String(s[stmt.map.stmtNo] ?? "") : `행 ${idx + 1}`}`;
    totalBilled += stmtAmt;

    const base = {
      id: `s-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      category: "ISSUE",
      tagClass: "tag-err",
      refNo,
      code,
      name,
      item: code ? `${code} · ${name}` : name,
      expectedText: "—",
      billedText: `${stmtQty}개 × ${won(stmtPrice)}`,
      diff: 0,
      adjustedAmt: 0,
      note: "",
      aliasPending: false,
      qty: stmtQty,
      price: stmtPrice,
      okey: key,
    };

    if (seen.has(key)) {
      const diff = -stmtAmt;
      totalDiff += diff;
      issues += 1;
      results.push({
        ...base,
        tag: "중복 청구",
        billedText: `${stmtQty}개 × ${won(stmtPrice)} = ${won(stmtAmt)}`,
        diff,
        adjustedAmt: 0,
        note: "같은 발주번호·품목코드가 두 번 청구되었습니다. 원 청구만 인정하고 이 행은 전액 제외합니다.",
      });
      return;
    }
    seen.add(key);

    const poRow = poMap.get(key);
    if (!poRow) {
      issues += 1;
      results.push({
        ...base,
        category: "HOLD",
        tagClass: "tag-hold",
        tag: "발주 미매칭",
        expectedText: "발주서 없음",
        billedText: won(stmtAmt),
        adjustedAmt: stmtAmt,
        note: "이 발주번호·품목코드에 해당하는 발주서가 없습니다. 담당자가 발주 여부를 확인해야 합니다.",
      });
      totalAdjusted += stmtAmt;
      return;
    }

    const poQty = num(poRow[po.map.qty]);
    const poPrice = num(poRow[po.map.price]);
    const poName = String(poRow[po.map.name] ?? "").trim();
    const retRow = retMap.get(key) || { qty: 0, amount: 0, notes: [], hasAmount: false };
    const netQty = poQty - retRow.qty;
    const expectedAmt = retRow.hasAmount
      ? (poQty * poPrice) - retRow.amount
      : netQty * poPrice;
    const diff = expectedAmt - stmtAmt;
    const nameDiff = norm(poName) !== norm(name) && poName && name;
    const aliased = aliases[aliasKey(code, poName, name)] === true;

    if (diff !== 0) {
      issues += 1;
      const reasons = [];
      if (stmtPrice !== poPrice) {
        reasons.push(`단가 불일치 — 계약 ${won(poPrice)} vs 청구 ${won(stmtPrice)} (${stmtQty}개 기준 ${won(diff)} 차이)`);
      }
      if (retRow.qty > 0) {
        const noteTxt = retRow.notes.filter(Boolean).join(", ");
        reasons.push(`반품·결품 ${retRow.qty}개가 청구에 반영되지 않음${noteTxt ? ` (${noteTxt})` : ""}`);
      } else if (stmtQty !== poQty) {
        reasons.push(`수량 불일치 — 발주 ${poQty}개 vs 청구 ${stmtQty}개`);
      }
      if (!reasons.length) reasons.push("금액이 맞지 않습니다. 발주서·명세서를 직접 확인해 주세요.");
      totalDiff += diff;
      totalAdjusted += expectedAmt;
      results.push({
        ...base,
        tag: retRow.qty > 0 ? "반품·결품 미차감" : stmtPrice !== poPrice ? "단가 불일치" : "수량 불일치",
        expectedText: `${netQty}개 × ${won(poPrice)} = ${won(expectedAmt)}`,
        billedText: `${stmtQty}개 × ${won(stmtPrice)} = ${won(stmtAmt)}`,
        diff,
        adjustedAmt: expectedAmt,
        note: reasons.join(" / "),
        qty: netQty,
        price: poPrice,
      });
      return;
    }

    if (nameDiff && !aliased) {
      issues += 1;
      holds += 1;
      totalAdjusted += expectedAmt;
      results.push({
        ...base,
        category: "HOLD",
        tagClass: "tag-hold",
        tag: "품목명 확인 보류",
        item: `${code} · 명세서 “${name}” / 발주 “${poName}”`,
        expectedText: `${netQty}개 × ${won(poPrice)} = ${won(expectedAmt)}`,
        billedText: `${stmtQty}개 × ${won(stmtPrice)} = ${won(stmtAmt)}`,
        diff: 0,
        adjustedAmt: expectedAmt,
        note: "품목코드와 금액은 일치하지만 품목명이 다릅니다. 같은 품목인지 담당자가 확인해야 합니다.",
        aliasPending: true,
        aliasPair: { code, poName, stmtName: name },
        qty: netQty,
        price: poPrice,
      });
      return;
    }

    totalAdjusted += expectedAmt;
    results.push({
      ...base,
      category: "MATCH",
      tagClass: "tag-ok",
      tag: aliased && nameDiff ? "정상 (별칭 승인됨)" : "정상 일치",
      expectedText: `${netQty}개 × ${won(poPrice)} = ${won(expectedAmt)}`,
      billedText: `${stmtQty}개 × ${won(stmtPrice)} = ${won(stmtAmt)}`,
      diff: 0,
      adjustedAmt: expectedAmt,
      note: aliased && nameDiff ? "이전에 승인한 품목 별칭으로 처리했습니다." : "발주·명세서·반품이 모두 일치합니다.",
      qty: netQty,
      price: poPrice,
    });
  });

  po.rows.forEach((p, idx) => {
    const key = `${String(p[po.map.poNo] ?? "").trim()}::${String(p[po.map.code] ?? "").trim()}`;
    if (seen.has(key)) return;
    if (po.map.partner && p[po.map.partner]) partnerNames.add(String(p[po.map.partner]).trim());
    issues += 1;
    holds += 1;
    const qty = num(p[po.map.qty]);
    const price = num(p[po.map.price]);
    const name = String(p[po.map.name] ?? "").trim();
    const code = String(p[po.map.code] ?? "").trim();
    results.push({
      id: `m-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      category: "HOLD",
      tagClass: "tag-hold",
      tag: "명세서 누락",
      refNo: `${String(p[po.map.poNo] ?? "")} / 미청구`,
      code,
      name,
      item: `${code} · ${name}`,
      expectedText: `${qty}개 × ${won(price)} = ${won(qty * price)}`,
      billedText: "0원 (명세서에 없음)",
      diff: 0,
      adjustedAmt: 0,
      note: "발주는 있으나 이번 달 거래명세서에 포함되지 않았습니다. 이월 청구인지 확인해 주세요.",
      aliasPending: false,
      okey: key,
    });
  });

  // 정렬: 오류 → 보류 → 정상
  const order = { ISSUE: 0, HOLD: 1, MATCH: 2 };
  results.sort((a, b) => order[a.category] - order[b.category]);

  state.results = results;
  state.totals = {
    billed: totalBilled,
    diff: totalDiff,
    adjusted: totalAdjusted,
    issues,
    holds,
    lines: stmt.rows.length,
  };
  state.partner =
    (state.files.stmt.map.partner && stmt.rows[0] && String(stmt.rows[0][stmt.map.partner] || "").trim()) ||
    [...partnerNames][0] ||
    "거래처";
  state.month = inferMonth(stmt.rows, stmt.map);

  renderKPIs();
  renderTable();
  renderPortal();
  buildShareLink();
  syncBuyerName();
  renderTaxPanel();
  renderReminder();
  const exp = $("btn-export-csv");
  if (exp) exp.disabled = false;
  const pa = $("btn-partner-approve");
  const pd = $("btn-partner-dispute");
  if (pa) pa.disabled = false;
  if (pd) pd.disabled = false;

  const tabCount = $("tab-count-issue");
  if (tabCount) tabCount.textContent = issues ? String(issues) : "";

  addAudit(
    "3자 대조 완료",
    `명세서 ${stmt.rows.length}건 → 청구 ${won(totalBilled)} · 조정 ${won(totalDiff)} · 확인 필요 ${issues}건 (보류 ${holds}건)`,
  );
  toast(`대조 완료 · 확인 필요 ${issues}건`);
}

function inferMonth(rows, map) {
  const keys = Object.keys(rows[0] || {});
  const dateKey = keys.find((k) => /일자|일시|거래일|날짜/.test(k));
  let d = null;
  if (dateKey) {
    const v = String(rows[0][dateKey] || "");
    const m = v.match(/(\d{4})[-.\/년]\s*(\d{1,2})/);
    if (m) d = new Date(Number(m[1]), Number(m[2]) - 1, 1);
  }
  if (!d) d = new Date();
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월`;
}

/* ---------------- Render: KPIs ---------------- */
function renderKPIs() {
  const strip = $("kpi-strip");
  if (!strip) return;
  strip.classList.remove("hidden");
  $("kpi-billed").innerHTML = wonHTML(state.totals.billed);
  $("kpi-lines").textContent = `명세서 ${state.totals.lines}라인 기준`;
  $("kpi-diff").innerHTML = wonHTML(state.totals.diff);
  const defended = state.totals.diff < 0 ? -state.totals.diff : 0;
  $("kpi-diff-sub").textContent = defended ? `청구에서 걸러낸 금액 ${won(defended)}` : "청구와 발주가 일치합니다";
  $("kpi-adjusted").innerHTML = wonHTML(state.totals.adjusted);
  $("kpi-vat").textContent = `VAT 포함 ${won(Math.round(state.totals.adjusted * 1.1))}`;
  $("kpi-issues").innerHTML = countHTML(state.totals.issues);
  $("kpi-issues-sub").textContent = `그중 확인 보류 ${state.totals.holds}건`;
}

/* ---------------- Render: table ---------------- */
function renderTable() {
  const tbody = $("result-tbody");
  if (!tbody) return;
  const counts = {
    ALL: state.results.length,
    ISSUE: state.results.filter((r) => r.category === "ISSUE").length,
    HOLD: state.results.filter((r) => r.category === "HOLD").length,
    MATCH: state.results.filter((r) => r.category === "MATCH").length,
  };
  $("pn-all").textContent = counts.ALL;
  $("pn-issue").textContent = counts.ISSUE;
  $("pn-hold").textContent = counts.HOLD;
  $("pn-match").textContent = counts.MATCH;

  const filtered = state.results.filter((r) => state.filter === "ALL" || r.category === state.filter);
  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty-cell"><strong>해당 조건의 항목이 없습니다</strong>다른 필터를 선택해 보세요.</td></tr>`;
    return;
  }

  // 단가 계산은 "15개 × 19,000원" + 총액 두 줄로 나눠 보여 줍니다 (금액 강조, 단가 보조)
  const calcCell = (text) => {
    const parts = String(text).split(" = ");
    if (parts.length === 2) {
      return `<span class="calc-unit">${esc(parts[0])}</span><span class="calc-total">${esc(parts[1])}</span>`;
    }
    return `<span class="calc-total">${esc(text)}</span>`;
  };

  tbody.innerHTML = filtered
    .map((r) => {
      const action = r.aliasPending
        ? `<br><button type="button" class="inline-btn" data-alias-id="${esc(r.id)}">같은 품목으로 승인</button>`
        : "";
      const diffCls = r.diff < 0 ? "diff-neg" : "diff-zero";
      return `<tr>
        <td data-label="상태"><span class="tag ${r.tagClass}">${esc(r.tag)}</span></td>
        <td data-label="번호"><span class="ref">${esc(r.refNo)}</span></td>
        <td data-label="품목">${r.code ? `<span class="item-code">${esc(r.code)}</span>` : ""}<span class="item-name">${esc(r.name || r.item)}</span></td>
        <td class="num" data-label="발주 기준">${calcCell(r.expectedText)}</td>
        <td class="num" data-label="명세서 청구">${calcCell(r.billedText)}</td>
        <td class="num ${diffCls}" data-label="차액">${r.diff === 0 ? "—" : won(r.diff)}</td>
        <td data-label="메모"><span class="note">${esc(r.note)}</span>${action}</td>
      </tr>`;
    })
    .join("");

  tbody.querySelectorAll("[data-alias-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = state.results.find((x) => x.id === btn.dataset.aliasId);
      if (!target || !target.aliasPair) return;
      const aliases = loadAliases();
      aliases[aliasKey(target.aliasPair.code, target.aliasPair.poName, target.aliasPair.stmtName)] = true;
      saveAliases(aliases);
      target.category = "MATCH";
      target.tag = "정상 (별칭 승인됨)";
      target.tagClass = "tag-ok";
      target.aliasPending = false;
      target.note = "담당자가 같은 품목으로 승인했습니다. 이 조합은 다음 달부터 자동으로 정상 처리됩니다.";
      state.totals.issues = Math.max(0, state.totals.issues - 1);
      state.totals.holds = Math.max(0, state.totals.holds - 1);
      renderKPIs();
      renderTable();
      renderPortal();
      buildShareLink();
      renderTaxPanel();
      renderReminder();
      const tabCount = $("tab-count-issue");
      if (tabCount) tabCount.textContent = state.totals.issues ? String(state.totals.issues) : "";
      addAudit(
        "별칭 승인",
        `${target.aliasPairs ? "" : ""}${target.aliasPair.code} · 발주 “${target.aliasPair.poName}” ↔ 명세서 “${target.aliasPair.stmtName}” 동일 품목 승인`,
      );
      toast("같은 품목으로 승인했습니다. 다음 달부터 자동 적용됩니다.");
    });
  });
}

/* ---------------- Render: portal ---------------- */
function renderPortal() {
  const title = $("portal-title");
  if (title) title.textContent = `${state.month || "이번 달"} 월말 정산 확인서 — ${state.partner || "거래처"} 귀중`;

  $("p-billed").innerHTML = wonHTML(state.totals.billed);
  $("p-lines").textContent = `명세서 ${state.totals.lines}라인 · 확인 필요 ${state.totals.issues}건`;
  $("p-diff").innerHTML = wonHTML(state.totals.diff);
  $("p-final").innerHTML = wonHTML(state.totals.adjusted);
  $("p-vat").textContent = `VAT 포함 ${won(Math.round(state.totals.adjusted * 1.1))}`;

  const list = $("portal-issues-list");
  const head = $("portal-issues-head");
  const issues = state.results.filter((r) => r.category !== "MATCH");
  if (head) {
    const total = state.truncatedTotal && state.truncatedTotal > issues.length ? state.truncatedTotal : issues.length;
    head.textContent = issues.length
      ? `조정·확인 항목 (${issues.length}건${total > issues.length ? ` / 전체 ${total}건` : ""})`
      : "조정·확인 항목";
  }
  if (list) {
    if (!issues.length) {
      list.innerHTML = `<p class="empty-cell"><strong>조정할 항목이 없습니다</strong>명세서 금액 그대로 확정하실 수 있습니다.</p>`;
    } else {
      const notice = state.truncatedTotal > issues.length
        ? `<p class="portal-trunc">링크 길이를 줄이기 위해 ${(state.truncatedTotal - issues.length).toLocaleString("ko-KR")}건은 표시하지 않았습니다. 자세한 내역은 발행 담당자에게 요청해 주세요.</p>`
        : "";
      list.innerHTML = notice + issues
        .map(
          (i) => `<div class="portal-issue-item">
            <div class="poi-main">
              <span class="tag ${i.tagClass}">${esc(i.tag)}</span>
              <div class="poi-title">${esc(i.name || i.item)} <span class="ref">${esc(i.refNo)}</span></div>
              <div class="poi-note">${esc(i.note)}</div>
            </div>
            <div class="poi-amt ${i.diff < 0 ? "diff-neg" : ""}">${i.diff === 0 ? "확인" : won(i.diff)}</div>
          </div>`,
        )
        .join("");
    }
  }
}

/* ---------------- Share link ---------------- */
function b64urlEncode(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64urlDecode(s) {
  const pad = s.length % 4 ? "=".repeat(4 - (s.length % 4)) : "";
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function buildPayload() {
  const rows = state.results
    .filter((r) => r.category !== "MATCH")
    .map((r) => ({
      t: r.tag,
      c: r.category === "HOLD" ? "h" : "e",
      r: r.refNo,
      n: r.name || "",
      d: r.diff,
      m: r.note,
    }));
  return {
    v: 2,
    p: state.partner,
    mo: state.month,
    b: state.totals.billed,
    df: state.totals.diff,
    a: state.totals.adjusted,
    i: state.totals.issues,
    l: state.totals.lines,
    rows,
  };
}

function hashId(payloadStr) {
  let h = 2166136261;
  for (let i = 0; i < payloadStr.length; i++) {
    h ^= payloadStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36).toUpperCase().padStart(6, "0").slice(0, 6);
}

function payloadId(payload) {
  return hashId(JSON.stringify(payload));
}

function b64urlFromBytes(bytes) {
  let bin = "";
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function bytesFromB64url(s) {
  const pad = s.length % 4 ? "=".repeat(4 - (s.length % 4)) : "";
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function encodePayload(payload) {
  const json = JSON.stringify(payload);
  if (typeof CompressionStream !== "undefined") {
    try {
      const stream = new Blob([json]).stream().pipeThrough(new CompressionStream("gzip"));
      const buf = new Uint8Array(await new Response(stream).arrayBuffer());
      return `z${b64urlFromBytes(buf)}`;
    } catch (e) { /* fall through */ }
  }
  return `p${b64urlEncode(json)}`;
}

async function decodePayload(token) {
  if (token.startsWith("z")) {
    if (typeof DecompressionStream === "undefined") throw new Error("unsupported");
    const stream = new Blob([bytesFromB64url(token.slice(1))]).stream().pipeThrough(new DecompressionStream("gzip"));
    return JSON.parse(await new Response(stream).text());
  }
  return JSON.parse(b64urlDecode(token.startsWith("p") ? token.slice(1) : token));
}

/* 링크 길이 상한 — 메신저·메일에서 잘리지 않도록 12,000자 이내로 맞춘다 */
const MAX_URL = 12000;

async function makeShareUrl() {
  if (!state.results.length) return "";
  const full = buildPayload();
  state.shareId = payloadId(full);
  const base = location.href.split("#")[0];
  let payload = full;
  let token = await encodePayload(payload);
  let url = `${base}#c=${token}`;

  if (url.length > MAX_URL && payload.rows.length) {
    // 항목이 많으면 표시 항목 수를 줄이고 총계는 그대로 유지한다
    let keep = payload.rows.length;
    while (url.length > MAX_URL && keep > 0) {
      keep = Math.floor(keep / 2);
      payload = { ...full, rows: full.rows.slice(0, keep), tr: full.rows.length, ti: full.i };
      token = await encodePayload(payload);
      url = `${base}#c=${token}`;
    }
  }
  return url;
}

async function buildShareLink() {
  const url = await makeShareUrl();
  state.shareUrl = url;
  const input = $("share-url");
  const openBtn = $("btn-open-link");
  const note = $("share-note");
  if (input) input.value = url || "대조를 실행하면 링크가 만들어집니다";
  if (note) {
    if (url && url.length > 6000) {
      note.textContent = `링크 길이 ${url.length.toLocaleString("ko-KR")}자 · 일부 메신저에서는 짧은 링크가 필요할 수 있습니다.`;
    } else if (url) {
      note.textContent = `링크 길이 ${url.length.toLocaleString("ko-KR")}자 · 새 탭이나 다른 브라우저에서도 같은 화면이 열립니다.`;
    } else {
      note.textContent = "";
    }
  }
  if (openBtn) {
    if (url) {
      openBtn.href = url;
      openBtn.style.pointerEvents = "";
      openBtn.style.opacity = "";
    } else {
      openBtn.href = "#";
      openBtn.style.pointerEvents = "none";
      openBtn.style.opacity = "0.45";
    }
  }
  renderReminder();
}

function kakaoText() {
  const p = state.partner || "거래처";
  const adj = state.totals.adjusted;
  const vat = Math.round(adj * 1.1);
  const dupN = state.results.filter((r) => r.tag === "중복 청구").length;
  const retN = state.results.filter((r) => /반품|결품/.test(r.tag)).length;
  const priceN = state.results.filter((r) => /단가/.test(r.tag)).length;
  const kind = [dupN ? `중복 ${dupN}건` : "", retN ? `반품·결품 ${retN}건` : "", priceN ? `단가 ${priceN}건` : ""]
    .filter(Boolean)
    .join("·");
  return [
    `[대조링크] ${state.month} 정산 확인 요청 — ${p}`,
    `· 명세서 합계: ${won(state.totals.billed)} (VAT 별도)`,
    `· 조정 차액: ${won(state.totals.diff)}${kind ? ` (${kind})` : ""}`,
    `· 확정 공급가액: ${won(adj)} / VAT 포함 ${won(vat)}`,
    "",
    "아래 링크에서 조정 내역을 확인하고 [이달 정산 확정]을 눌러 주세요. 로그인 없이 열립니다.",
    state.shareUrl || "(대조를 실행하면 링크가 생성됩니다)",
  ].join("\n");
}

async function copyText(text, okMsg) {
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
    toast(okMsg);
    return true;
  } catch (e) {
    toast("복사가 막혀 있습니다. 링크를 길게 눌러 직접 복사해 주세요.");
    return false;
  }
}

/* ---------------- Portal-only mode (opened by partner) ---------------- */
function enterPortalMode(payload, rawHash) {
  state.portalOnly = true;
  document.body.classList.add("portal-mode");
  state.partner = payload.p || "거래처";
  state.month = payload.mo || "";
  state.totals = {
    billed: payload.b || 0,
    diff: payload.df || 0,
    adjusted: payload.a || 0,
    issues: payload.i || 0,
    holds: 0,
    lines: payload.l || 0,
  };
  state.shareId = payloadId(payload);
  state.shareUrl = location.href;
  state.truncatedTotal = payload.tr || (payload.rows || []).length;
  state.results = (payload.rows || []).map((r, i) => ({
    id: `p-${i}`,
    category: r.c === "h" ? "HOLD" : "ISSUE",
    tagClass: r.c === "h" ? "tag-hold" : "tag-err",
    tag: r.t,
    refNo: r.r,
    code: "",
    name: r.n,
    item: r.n,
    expectedText: "",
    billedText: "",
    diff: r.d || 0,
    adjustedAmt: 0,
    note: r.m,
    aliasPending: false,
  }));

  switchTab("portal");
  renderPortal();
  setPortalStatus("pending", "확인 대기");
  const pa = $("btn-partner-approve");
  const pd = $("btn-partner-dispute");
  if (pa) pa.disabled = false;
  if (pd) pd.disabled = false;

  const saved = loadReceipt(state.shareId);
  if (saved) {
    applyReceipt(saved, false);
  }
  addAudit("정산서 열람", `${state.partner} · ${state.month} 정산 확인서를 열었습니다 (확인 대기)`);

  const sub = $("portal-sub");
  if (sub) sub.textContent = "차액·반품 조정 내역을 확인하시고, 아래 버튼으로 확정 또는 이의를 남겨 주세요. 로그인은 필요하지 않습니다.";
  const sharePanel = $("share-panel");
  if (sharePanel) sharePanel.hidden = true;
  const receiptEntry = $("receipt-entry");
  if (receiptEntry) receiptEntry.hidden = true;
  const tableBtn = $("tabbtn-workspace");
  if (tableBtn) tableBtn.hidden = true;
  const auditBtn = $("tabbtn-audit");
  if (auditBtn) auditBtn.hidden = true;
  /* 발행 담당자용 화면은 거래처 화면에 보이지 않게 둔다 */
  const taxPanel = $("tax-panel");
  if (taxPanel) taxPanel.hidden = true;
  const remindPanel = $("remind-panel");
  if (remindPanel) remindPanel.hidden = true;
}

function loadReceipt(id) {
  try {
    const raw = localStorage.getItem(LS.receipt(id));
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}
function saveReceipt(id, obj) {
  try { localStorage.setItem(LS.receipt(id), JSON.stringify(obj)); return true; }
  catch (e) { return false; }
}

function setPortalStatus(kind, text) {
  const badge = $("portal-status-badge");
  if (!badge) return;
  badge.className = `status-pill ${kind}`;
  badge.textContent = text;
}

function applyReceipt(rec, announce) {
  state.receiptStatus = rec.status;
  if (rec.status === "approved") {
    setPortalStatus("approved", "정산 확정 완료");
    showReceiptBox("확정이 기록되었습니다", "아래 확인코드를 발행 담당자에게 보내 주시면 정산 기록에 남습니다.", rec.code, "approved");
  } else {
    setPortalStatus("disputed", "이의 제기됨");
    showReceiptBox("이의가 기록되었습니다", "아래 확인코드와 사유를 발행 담당자에게 보내 주세요. 담당자가 조정 후 다시 요청드립니다.", rec.code, "disputed");
  }
  const form = $("portal-form");
  const buttons = $("portal-buttons");
  if (form) form.hidden = true;
  if (buttons) buttons.hidden = true;
  if (announce) toast(rec.status === "approved" ? "정산을 확정했습니다." : "이의를 기록했습니다.");
}

function showReceiptBox(title, desc, code, kind) {
  const box = $("receipt-box");
  if (!box) return;
  box.hidden = false;
  $("receipt-title").textContent = title;
  $("receipt-desc").textContent = desc;
  $("receipt-code").textContent = code;
  box.dataset.kind = kind;
}

/* ---------------- Audit ---------------- */
function addAudit(type, message) {
  const cls =
    /완료|확정|승인/.test(type) ? "is-ok" : /오류|이의/.test(type) ? "is-warn" : /열람|로드/.test(type) ? "is-info" : "";
  state.auditLogs.unshift({ time: stamp(), type, message, cls });
  renderAudit();
}

function renderAudit() {
  const list = $("audit-log-list");
  if (!list) return;
  if (!state.auditLogs.length) {
    list.innerHTML = `<li class="audit-empty">아직 실행된 기록이 없습니다. 샘플을 불러와 대조를 실행해 보세요.</li>`;
    return;
  }
  list.innerHTML = state.auditLogs
    .map(
      (l) => `<li>
        <span class="audit-time">${esc(l.time)}</span>
        <span class="audit-type ${l.cls}">${esc(l.type)}</span>
        <span class="audit-msg">${esc(l.message)}</span>
      </li>`,
    )
    .join("");
}

/* ---------------- CSV export ---------------- */
function exportCSV() {
  if (!state.results.length) return;
  const header = [
    "거래처", "정산월", "발주/명세서번호", "품목코드", "품목명", "상태", "차액", "확정공급가액", "검증메모",
  ].join(",");
  const q = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;
  const rows = state.results.map((r) =>
    [state.partner, state.month, r.refNo, r.code, r.name || r.item, r.tag, r.diff, r.adjustedAmt, r.note].map(q).join(","),
  );
  const footer = [
    "",
    ["합계", state.partner, state.month, "", "", "", state.totals.diff, state.totals.adjusted, ""].map(q).join(","),
  ];
  const blob = new Blob(["\uFEFF" + [header, ...rows, ...footer].join("\r\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `대조링크_${state.partner}_${state.month.replace(/\s/g, "")}_정산요약.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  addAudit("CSV 내보내기", "확정 정산 요약 CSV를 내려받았습니다");
  toast("정산 요약 CSV를 내려받았습니다");
}

/* ================= 세금계산서 발행 준비 (홈택스·이카운트) ================= */
const TAX_LS = "dl.taxinfo.v1";

/* 홈택스 전자(세금)계산서 일괄발급 업로드 양식과 같은 59개 열, 같은 순서.
   (국세청 일괄작성 양식 1행 머리글 기준. 실제 업로드는 홈택스에서 내려받은 공식 양식에 값만 붙여넣는다.) */
const HT_COLUMNS = (() => {
  const head = [
    "전자(세금)계산서 종류 (01:일반, 02:영세율)", "작성일자",
    "공급자 등록번호 (\"-\" 없이 입력)", "공급자 종사업장번호", "공급자 상호", "공급자 성명",
    "공급자 사업장주소", "공급자 업태", "공급자 종목", "공급자 이메일",
    "공급받는자 등록번호 (\"-\" 없이 입력)", "공급받는자 종사업장번호", "공급받는자 상호", "공급받는자 성명",
    "공급받는자 사업장주소", "공급받는자 업태", "공급받는자 종목", "공급받는자 이메일1", "공급받는자 이메일2",
    "공급가액", "세액", "비고",
  ];
  const items = [];
  for (let i = 1; i <= 4; i++) {
    items.push(`일자${i} (2자리, 작성년월 제외)`, `품목${i}`, `규격${i}`, `수량${i}`, `단가${i}`, `공급가액${i}`, `세액${i}`, `품목비고${i}`);
  }
  return [...head, ...items, "현금", "수표", "어음", "외상미수금", "영수(01), 청구(02)"];
})();

/* 이카운트 매출전표 웹자료올리기 서식 항목 (이카운트 안내 기준) */
const ECOUNT_COLUMNS = ["일자", "부가세유형", "거래처코드", "공급가액", "부가세", "적요", "매출계정코드", "입금계좌"];

const TAX_FIELDS = [
  "tax-date", "tax-supplier-no", "tax-supplier-name", "tax-supplier-rep",
  "tax-buyer-no", "tax-buyer-name", "tax-supplier-addr", "tax-supplier-biz",
  "tax-supplier-item", "tax-supplier-email", "tax-buyer-addr", "tax-buyer-email",
];

const val = (id) => { const el = $(id); return el ? String(el.value || "").trim() : ""; };
const onlyDigits = (v) => String(v == null ? "" : v).replace(/\D/g, "");
const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };
const isoToYYYYMMDD = (iso) => {
  const m = String(iso || "").match(/(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[1]}${m[2]}${m[3]}` : "";
};
const koreanDate = (iso) => {
  const m = String(iso || "").match(/(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${Number(m[1])}년 ${Number(m[2])}월 ${Number(m[3])}일` : "";
};
const dayOfMonth = (iso) => { const m = String(iso || "").match(/-(\d{2})$/); return m ? m[1] : ""; };

/* 사업자등록번호는 홈택스·이카운트 모두 숫자 10자리만 받는다 */
function bizNoOf(id) {
  const d = onlyDigits(val(id));
  return d.length === 10 ? d : "";
}

function loadTaxInfo() {
  try { return JSON.parse(localStorage.getItem(TAX_LS) || "{}") || {}; } catch (e) { return {}; }
}
function saveTaxInfo() {
  try {
    const o = {};
    TAX_FIELDS.forEach((id) => { const el = $(id); if (el) o[id] = el.value; });
    localStorage.setItem(TAX_LS, JSON.stringify(o));
  } catch (e) { /* 저장이 막혀도 발행 파일은 만들 수 있게 둔다 */ }
}

function taxFigures() {
  const supply = Math.round(Number(state.totals.adjusted) || 0);
  const vat = Math.round(supply * 0.1);
  return { supply, vat, total: supply + vat };
}

function confirmedLineCount() {
  return state.results.filter((r) => Math.round(Number(r.adjustedAmt) || 0) > 0).length;
}

function issueDateISO() {
  const v = val("tax-date");
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : todayISO();
}

function buyerNameValue() {
  return val("tax-buyer-name") || state.partner || "";
}

/* 정산월의 다음 달 10일 — 월합계 세금계산서 발급 기한 */
function monthDeadlineISO() {
  const m = String(state.month || "").match(/(\d{4})\D+(\d{1,2})/);
  let y;
  let mo;
  if (m) { y = Number(m[1]); mo = Number(m[2]); } else { const d = new Date(); y = d.getFullYear(); mo = d.getMonth() + 1; }
  const next = new Date(y, mo, 10);
  return `${next.getFullYear()}-${pad2(next.getMonth() + 1)}-${pad2(next.getDate())}`;
}

function taxItemName() {
  return `${state.month || "이번 달"} 납품대금`;
}

function hometaxRowValues() {
  const f = taxFigures();
  const iso = issueDateISO();
  const row = new Array(HT_COLUMNS.length).fill("");
  row[0] = "01";
  row[1] = isoToYYYYMMDD(iso);
  row[2] = bizNoOf("tax-supplier-no");
  row[3] = "";
  row[4] = val("tax-supplier-name");
  row[5] = val("tax-supplier-rep");
  row[6] = val("tax-supplier-addr");
  row[7] = val("tax-supplier-biz");
  row[8] = val("tax-supplier-item");
  row[9] = val("tax-supplier-email");
  row[10] = bizNoOf("tax-buyer-no");
  row[11] = "";
  row[12] = buyerNameValue();
  row[13] = "";
  row[14] = val("tax-buyer-addr");
  row[15] = "";
  row[16] = "";
  row[17] = val("tax-buyer-email");
  row[18] = "";
  row[19] = f.supply;
  row[20] = f.vat;
  row[21] = `${state.month || ""} 대조링크 정산 확정분`.trim();
  row[22] = dayOfMonth(iso);
  row[23] = taxItemName();
  row[24] = "";
  row[25] = 1;
  row[26] = f.supply;
  row[27] = f.supply;
  row[28] = f.vat;
  row[29] = confirmedLineCount() ? `품목 ${confirmedLineCount()}건` : "";
  row[58] = "02";
  return row;
}

function ecountRowValues() {
  const f = taxFigures();
  const iso = issueDateISO();
  const memo = `${state.month || ""} 납품대금 (${state.partner || "거래처"}, 품목 ${confirmedLineCount()}건)`.trim();
  return [iso, "11", bizNoOf("tax-buyer-no"), f.supply, f.vat, memo, "", ""];
}

/* 품목·수량·단가 상세 — 이카운트 매출전표 업로드에는 이 칸이 없어 참고 시트로만 담는다 */
function itemDetailMatrix() {
  const iso = issueDateISO();
  const head = ["일자", "거래처명", "품목코드", "품목명", "수량", "단가", "공급가액", "부가세", "상태"];
  const rows = state.results
    .filter((r) => Math.round(Number(r.adjustedAmt) || 0) > 0)
    .map((r) => {
      const amt = Math.round(Number(r.adjustedAmt) || 0);
      const qty = Number(r.qty) || 1;
      const price = Number(r.price) || amt;
      return [iso, buyerNameValue(), r.code || "", r.name || r.item || "", qty, price, amt, Math.round(amt * 0.1), r.tag || ""];
    });
  return [head, ...rows];
}

function csvFromMatrix(rows) {
  const q = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;
  return "\uFEFF" + rows.map((r) => r.map(q).join(",")).join("\r\n");
}

const safeFilePart = (s) => String(s || "").replace(/[\\/:*?"<>|\s]+/g, "") || "거래처";

function downloadBlob(filename, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadText(filename, text) {
  downloadBlob(filename, new Blob([text], { type: "text/csv;charset=utf-8;" }));
}

function missingBizNos() {
  const miss = [];
  if (!bizNoOf("tax-supplier-no")) miss.push("공급자 등록번호");
  if (!bizNoOf("tax-buyer-no")) miss.push("공급받는자 등록번호");
  return miss;
}

function afterTaxDownload(label, filename) {
  saveTaxInfo();
  const f = taxFigures();
  addAudit(label, `${state.partner} ${state.month} · 공급가액 ${won(f.supply)} · 세액 ${won(f.vat)} · ${filename}`);
  const miss = missingBizNos();
  if (miss.length) {
    toast(`${miss.join("·")}가 비어 있는 채로 내려받았습니다. 양식에서 채워 주세요`);
  } else {
    toast(`${label} 파일을 내려받았습니다`);
  }
}

function exportHomeTaxCsv() {
  if (!state.results.length) { toast("먼저 3자 대조를 실행해 주세요"); return; }
  const filename = `대조링크_홈택스일괄발급_${safeFilePart(state.partner)}_${isoToYYYYMMDD(issueDateISO())}.csv`;
  downloadText(filename, csvFromMatrix([HT_COLUMNS, hometaxRowValues()]));
  afterTaxDownload("홈택스 일괄발급 파일", filename);
}

function exportEcountCsv() {
  if (!state.results.length) { toast("먼저 3자 대조를 실행해 주세요"); return; }
  const filename = `대조링크_이카운트매출전표_${safeFilePart(state.partner)}_${isoToYYYYMMDD(issueDateISO())}.csv`;
  downloadText(filename, csvFromMatrix([ECOUNT_COLUMNS, ecountRowValues()]));
  afterTaxDownload("이카운트 매출전표 파일", filename);
}

function exportXlsx() {
  if (!state.results.length) { toast("먼저 3자 대조를 실행해 주세요"); return; }
  const filename = `대조링크_발행파일_${safeFilePart(state.partner)}_${isoToYYYYMMDD(issueDateISO())}.xlsx`;
  const blob = buildXlsx([
    { name: "홈택스일괄발급", rows: [HT_COLUMNS, hometaxRowValues()] },
    { name: "이카운트매출전표", rows: [ECOUNT_COLUMNS, ecountRowValues()] },
    { name: "이카운트품목상세", rows: itemDetailMatrix() },
  ]);
  downloadBlob(filename, blob);
  afterTaxDownload("엑셀 발행 파일", filename);
}

/* ---------- 의존성 없는 최소 XLSX 생성 (ZIP 저장 방식) ---------- */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
const utf8Bytes = (s) => new TextEncoder().encode(s);

function zipStore(files) {
  const chunks = [];
  const central = [];
  let offset = 0;
  const now = new Date();
  const dosTime = ((now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2)) & 0xffff;
  const dosDate = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xffff;
  files.forEach((f) => {
    const nameBytes = utf8Bytes(f.name);
    const crc = crc32(f.data);
    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, f.data.length, true);
    lv.setUint32(22, f.data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nameBytes, 30);
    chunks.push(local, f.data);

    const cd = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(cd.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, f.data.length, true);
    cv.setUint32(24, f.data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    cd.set(nameBytes, 46);
    central.push(cd);
    offset += local.length + f.data.length;
  });
  const centralSize = central.reduce((n, c) => n + c.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  return new Blob([...chunks, ...central, end], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

const xmlEsc = (s) =>
  String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]));

function colLetter(i) {
  let s = "";
  let n = i + 1;
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function sheetXml(rows) {
  const body = rows
    .map((row, r) => {
      const cells = row
        .map((v, c) => {
          const ref = `${colLetter(c)}${r + 1}`;
          if (typeof v === "number" && Number.isFinite(v)) return `<c r="${ref}"><v>${v}</v></c>`;
          return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xmlEsc(v)}</t></is></c>`;
        })
        .join("");
      return `<row r="${r + 1}">${cells}</row>`;
    })
    .join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${body}</sheetData></worksheet>`;
}

function buildXlsx(sheets) {
  const files = [];
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets
    .map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`)
    .join("")}</Types>`;
  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
  const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets
    .map((s, i) => `<sheet name="${xmlEsc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
    .join("")}</sheets></workbook>`;
  const workbookRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets
    .map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`)
    .join("")}</Relationships>`;
  files.push({ name: "[Content_Types].xml", data: utf8Bytes(contentTypes) });
  files.push({ name: "_rels/.rels", data: utf8Bytes(rootRels) });
  files.push({ name: "xl/workbook.xml", data: utf8Bytes(workbook) });
  files.push({ name: "xl/_rels/workbook.xml.rels", data: utf8Bytes(workbookRels) });
  sheets.forEach((s, i) => files.push({ name: `xl/worksheets/sheet${i + 1}.xml`, data: utf8Bytes(sheetXml(s.rows)) }));
  return zipStore(files);
}

/* ---------- 미확정 거래처 리마인드 ---------- */
function reminderStatusInfo() {
  if (state.receiptStatus === "approved") return { kind: "approved", label: "확정 완료" };
  if (state.receiptStatus === "disputed") return { kind: "disputed", label: "이의 접수" };
  return { kind: "pending", label: "확정 전" };
}

function reminderText() {
  const iso = val("remind-deadline") || monthDeadlineISO();
  const f = taxFigures();
  const partner = state.partner || "거래처";
  const month = state.month || "이번 달";
  const link = state.shareUrl || "(대조를 실행하면 확정 링크가 만들어집니다)";

  if (state.receiptStatus === "approved") {
    return [
      `[대조링크] ${month} 정산 확인 완료 — ${partner}`,
      "",
      `${partner} 담당자님, ${month} 정산 확인해 주셔서 감사합니다.`,
      `· 확정 공급가액: ${won(f.supply)} (VAT 별도)`,
      `· 부가세 포함: ${won(f.total)}`,
      "",
      "확인하신 금액으로 세금계산서를 발행한 뒤 다시 안내드리겠습니다.",
      link,
    ].join("\n");
  }

  const overdue = Boolean(iso) && iso < todayISO();
  const lines = [
    `[대조링크] ${month} 정산 확인 부탁드립니다 — ${partner}`,
    "",
    `${partner} 담당자님, ${month} 납품 정산 확인서를 다시 보내드립니다.`,
    "세금계산서 발행 전에 아래 금액만 확인해 주시면 됩니다.",
    "",
    `· 확정 공급가액: ${won(f.supply)} (VAT 별도)`,
    `· 부가세 포함: ${won(f.total)}`,
    `· 확인 마감일: ${koreanDate(iso)}${overdue ? " (마감일이 지났습니다)" : ""}`,
    "",
  ];
  if (state.receiptStatus === "disputed") {
    lines.push("남겨 주신 이의 사유는 확인하고 있습니다. 조정 결과는 따로 안내드리겠습니다.", "");
  }
  lines.push(
    "아래 링크를 열고 [이달 정산 확정]을 눌러 주세요. 로그인은 필요하지 않습니다.",
    link,
    "",
    overdue
      ? "발행 일정이 밀리지 않도록 오늘 회신 부탁드립니다. 확인이 어려우시면 이 메시지에 회신 주세요."
      : "마감일까지 회신 주시면 이번 달 세금계산서 발행 일정에 맞춰 진행하겠습니다. 확인이 어려우시면 이 메시지에 회신 주세요.",
  );
  return lines.join("\n");
}

function renderReminder() {
  const ta = $("remind-text");
  if (!ta) return;
  const st = reminderStatusInfo();
  const badge = $("remind-status");
  if (badge) {
    badge.className = `status-pill ${st.kind}`;
    badge.textContent = st.label;
  }
  ta.value = state.results.length ? reminderText() : "대조를 실행하면 리마인드 문구가 여기에 만들어집니다.";
  const hint = $("remind-deadline-hint");
  if (hint) hint.textContent = koreanDate(val("remind-deadline") || monthDeadlineISO());
}

function renderTaxPanel() {
  const ready = state.results.length > 0;
  const f = taxFigures();
  const badge = $("tax-badge");
  if (badge) {
    badge.className = `status-pill ${ready ? "approved" : "pending"}`;
    badge.textContent = ready ? "발행 파일 만들기" : "대조 후 사용";
  }
  const supply = $("tax-supply");
  if (supply) supply.innerHTML = wonHTML(f.supply);
  const vat = $("tax-vat");
  if (vat) vat.innerHTML = wonHTML(f.vat);
  const total = $("tax-total");
  if (total) total.innerHTML = wonHTML(f.total);
  const sub = $("tax-supply-sub");
  if (sub) sub.textContent = ready ? `확정 품목 ${confirmedLineCount()}건 기준` : "대조를 실행하면 계산됩니다";
  const dateHint = $("tax-date-hint");
  if (dateHint) dateHint.textContent = koreanDate(issueDateISO());

  const msgs = [];
  if (ready) {
    const miss = missingBizNos();
    if (miss.length) msgs.push(`${miss.join("·")}가 비어 있습니다. 이대로 내려받으면 빈칸으로 만들어지니, 홈택스 양식이나 이카운트에서 채워 주세요.`);
    if (state.totals.holds > 0) msgs.push(`확인 보류 ${state.totals.holds}건의 금액도 확정 공급가액에 포함되어 있습니다. 발행 전에 확인해 주세요.`);
  }
  const warn = $("tax-warn");
  if (warn) {
    warn.hidden = msgs.length === 0;
    warn.textContent = msgs.join(" ");
  }
  ["btn-tax-hometax-csv", "btn-tax-ecount-csv", "btn-tax-xlsx", "btn-export-hometax", "btn-export-ecount"].forEach((id) => {
    const b = $(id);
    if (b) b.disabled = !ready;
  });

  /* 마감일은 정산월이 바뀌면 다시 계산하고, 담당자가 고친 날짜는 그대로 둔다 */
  const deadline = $("remind-deadline");
  if (deadline && deadline.dataset.auto !== "0") {
    deadline.dataset.auto = "1";
    const want = monthDeadlineISO();
    if (deadline.value !== want) deadline.value = want;
  }
}

function syncBuyerName() {
  const el = $("tax-buyer-name");
  if (!el) return;
  const prevAuto = el.dataset.autoPartner || "";
  if (!el.value || el.value === prevAuto) {
    el.value = state.partner || "";
    el.dataset.autoPartner = state.partner || "";
    saveTaxInfo();
  }
}

function initTaxPanel() {
  const saved = loadTaxInfo();
  TAX_FIELDS.forEach((id) => {
    const el = $(id);
    if (el && saved[id]) el.value = saved[id];
  });
  const dateEl = $("tax-date");
  if (dateEl && !dateEl.value) dateEl.value = todayISO();

  TAX_FIELDS.forEach((id) => {
    const el = $(id);
    if (!el) return;
    el.addEventListener("change", () => { saveTaxInfo(); renderTaxPanel(); });
  });

  const deadline = $("remind-deadline");
  if (deadline) {
    if (!deadline.value) deadline.value = monthDeadlineISO();
    deadline.dataset.auto = "1";
    deadline.addEventListener("change", () => {
      deadline.dataset.auto = "0";
      renderReminder();
    });
  }

  renderTaxPanel();
  renderReminder();
}

/* ---------------- Tabs ---------------- */
function switchTab(name) {
  document.querySelectorAll(".tab-btn").forEach((b) => {
    const on = b.dataset.tab === name;
    b.classList.toggle("active", on);
    b.setAttribute("aria-selected", on ? "true" : "false");
  });
  document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${name}`));
}

/* ---------------- ROI ---------------- */
function initRoi() {
  const ids = ["roi-hours", "roi-wage", "roi-fix", "roi-cost"];
  const el = {};
  ids.forEach((id) => { el[id] = $(id); });
  if (!el["roi-hours"]) return;

  const paint = (input) => {
    const min = Number(input.min);
    const max = Number(input.max);
    const pct = ((Number(input.value) - min) / (max - min)) * 100;
    input.style.setProperty("--fill", `${pct}%`);
  };

  const calc = () => {
    const hours = Number(el["roi-hours"].value);
    const wage = Number(el["roi-wage"].value);
    const fix = Number(el["roi-fix"].value);
    const cost = Number(el["roi-cost"].value);
    const timeSave = hours * wage * 0.7 * 12;
    const fixSave = fix * cost * 0.6;
    const total = timeSave + fixSave;
    const fee = 79000 * 12;

    $("roi-hours-out").textContent = `${hours}시간`;
    $("roi-wage-out").textContent = `${wage.toLocaleString("ko-KR")}원`;
    $("roi-fix-out").textContent = `${fix}건`;
    $("roi-cost-out").textContent = `${cost.toLocaleString("ko-KR")}원`;

    $("roi-total").innerHTML = wonHTML(total);
    $("roi-save-time").textContent = won(timeSave);
    $("roi-save-fix").textContent = won(fixSave);
    $("roi-fee").textContent = won(fee);
    $("roi-net").textContent = won(total - fee);
    const mult = fee ? total / fee : 0;
    $("roi-mult").textContent = `연 요금의 ${mult.toFixed(1)}배`;
    ids.forEach((id) => paint(el[id]));
  };

  ids.forEach((id) => el[id].addEventListener("input", calc));
  calc();
}

/* ---------------- Samples ---------------- */
function loadSample(kind, autoRun = true) {
  const s = SAMPLE[kind];
  if (!s) return;
  applyTable("po", parseDelimited(s.po), `샘플_${kind}_발주서.csv`);
  applyTable("stmt", parseDelimited(s.stmt), `샘플_${kind}_거래명세서.csv`);
  applyTable("ret", parseDelimited(s.ret), `샘플_${kind}_반품내역.csv`);
  state.partner = s.partner;
  state.month = s.month;
  addAudit("샘플 로드", `${s.partner} ${s.month} 샘플 3종을 불러왔습니다`);
  if (autoRun) runReconciliation();
}

/* ---------------- Init ---------------- */
function initDropZones() {
  ["po", "stmt", "ret"].forEach((kind) => {
    const drop = $(`drop-${kind}`);
    const input = $(`file-${kind}`);
    if (!drop || !input) return;

    input.addEventListener("change", (e) => {
      handleFiles(kind, e.target.files, false);
      e.target.value = "";
    });

    ["dragenter", "dragover"].forEach((ev) =>
      drop.addEventListener(ev, (e) => {
        e.preventDefault();
        drop.classList.add("is-over");
      }),
    );
    ["dragleave", "drop"].forEach((ev) =>
      drop.addEventListener(ev, (e) => {
        e.preventDefault();
        drop.classList.remove("is-over");
      }),
    );
    drop.addEventListener("drop", (e) => {
      const files = e.dataTransfer && e.dataTransfer.files;
      if (files && files.length) handleFiles(kind, files, false);
    });
  });

  document.querySelectorAll("[data-map-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const panel = $(`map-panel-${btn.dataset.mapToggle}`);
      if (!panel) return;
      const open = panel.classList.toggle("open");
      btn.textContent = open ? "열 매핑 닫기" : "열 매핑";
    });
  });
}

function initTabs() {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });
}

function initActions() {
  const run = $("btn-run-reconcile");
  if (run) run.addEventListener("click", runReconciliation);

  document.querySelectorAll("#filter-pills .pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      document.querySelectorAll("#filter-pills .pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      state.filter = pill.dataset.filter;
      renderTable();
    });
  });

  document.querySelectorAll("[data-demo-sample]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const kind = btn.dataset.demoSample || "food";
      loadSample(kind, true);
      const demo = $("demo");
      if (demo) demo.scrollIntoView({ behavior: "smooth", block: "start" });
      switchTab("workspace");
    });
  });

  document.querySelectorAll("[data-goto-demo]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const demo = $("demo");
      if (demo) demo.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  const exp = $("btn-export-csv");
  if (exp) exp.addEventListener("click", exportCSV);

  ["btn-tax-hometax-csv", "btn-export-hometax"].forEach((id) => {
    const b = $(id);
    if (b) b.addEventListener("click", exportHomeTaxCsv);
  });
  ["btn-tax-ecount-csv", "btn-export-ecount"].forEach((id) => {
    const b = $(id);
    if (b) b.addEventListener("click", exportEcountCsv);
  });
  const xlsxBtn = $("btn-tax-xlsx");
  if (xlsxBtn) xlsxBtn.addEventListener("click", exportXlsx);

  const copyRemind = $("btn-copy-remind");
  if (copyRemind)
    copyRemind.addEventListener("click", () => {
      if (!state.results.length) {
        toast("먼저 3자 대조를 실행해 주세요");
        return;
      }
      copyText(reminderText(), "리마인드 문구를 복사했습니다");
      addAudit("리마인드 문구 복사", `${state.partner} · ${state.month} ${reminderStatusInfo().label} 안내 문구`);
    });

  const copyLink = $("btn-copy-link");
  if (copyLink)
    copyLink.addEventListener("click", () => {
      if (!state.shareUrl) {
        toast("먼저 3자 대조를 실행해 주세요");
        return;
      }
      copyText(state.shareUrl, "확정 링크를 복사했습니다");
    });

  const copyKakao = $("btn-copy-kakao");
  if (copyKakao)
    copyKakao.addEventListener("click", () => {
      if (!state.shareUrl) {
        toast("먼저 3자 대조를 실행해 주세요");
        return;
      }
      copyText(kakaoText(), "카톡·메일용 요약 문구를 복사했습니다");
    });

  const printBtn = $("btn-print");
  if (printBtn) printBtn.addEventListener("click", () => window.print());

  const approve = $("btn-partner-approve");
  if (approve)
    approve.addEventListener("click", () => {
      const name = ($("partner-name").value || "").trim();
      if (!name) {
        $("partner-name").focus();
        toast("확인자 성명을 적어 주세요");
        return;
      }
      if (!state.totals.billed && !state.results.length) {
        toast("먼저 대조를 실행해 주세요");
        return;
      }
      const id = state.shareId || payloadId(buildPayload());
      const code = `DL-${id.slice(0, 4)}-${Date.now().toString(36).slice(-4).toUpperCase()}`;
      const rec = { status: "approved", code, by: name, at: stamp(), amount: state.totals.adjusted };
      saveReceipt(id, rec);
      applyReceipt(rec, true);
      addAudit("거래처 정산 확정", `${name} · ${won(state.totals.adjusted)} 확정 · 확인코드 ${code}`);
    });

  const dispute = $("btn-partner-dispute");
  if (dispute)
    dispute.addEventListener("click", () => {
      const name = ($("partner-name").value || "").trim();
      const comment = ($("dispute-comment").value || "").trim();
      if (!name) {
        $("partner-name").focus();
        toast("확인자 성명을 적어 주세요");
        return;
      }
      if (!comment) {
        $("dispute-comment").focus();
        toast("이의 사유를 적어 주세요");
        return;
      }
      const id = state.shareId || payloadId(buildPayload());
      const code = `DL-${id.slice(0, 4)}-${Date.now().toString(36).slice(-4).toUpperCase()}`;
      const rec = { status: "disputed", code, by: name, at: stamp(), comment };
      saveReceipt(id, rec);
      applyReceipt(rec, true);
      addAudit("거래처 이의 제기", `${name} · 사유: ${comment} · 확인코드 ${code}`);
    });

  const copyReceipt = $("btn-copy-receipt");
  if (copyReceipt)
    copyReceipt.addEventListener("click", () => {
      const code = $("receipt-code").textContent;
      const kind = $("receipt-box").dataset.kind;
      const msg =
        kind === "approved"
          ? `[대조링크] ${state.month} ${state.partner} 정산을 확정했습니다.\n확인코드: ${code}\n공급가액: ${won(state.totals.adjusted)} (VAT 별도)`
          : `[대조링크] ${state.month} ${state.partner} 정산에 이의가 있습니다.\n확인코드: ${code}\n사유: ${($("dispute-comment").value || "").trim() || "차액 재확인 요청"}`;
      copyText(msg, "회신 문구를 복사했습니다");
    });

  const recordBtn = $("btn-record-receipt");
  if (recordBtn)
    recordBtn.addEventListener("click", () => {
      const v = ($("receipt-input").value || "").trim().toUpperCase();
      if (!/^DL-[A-Z0-9]{3,6}-[A-Z0-9]{3,6}$/.test(v)) {
        $("receipt-input").focus();
        toast("확인코드 형식을 확인해 주세요 (예: DL-7K2M-4QXF)");
        return;
      }
      addAudit("거래처 회신 코드 기록", `${v} · ${state.partner} ${state.month} 정산 확인 회신`);
      $("receipt-input").value = "";
      toast("확인코드를 기록에 남겼습니다");
    });
}

async function initHash() {
  const hash = location.hash || "";
  const m = hash.match(/[#&]c=([A-Za-z0-9\-_]+)/);
  if (!m) return;
  try {
    const payload = await decodePayload(m[1]);
    enterPortalMode(payload, m[1]);
  } catch (e) {
    toast("링크가 손상되었습니다. 발행 담당자에게 다시 요청해 주세요.");
  }
}

/* 현재 보고 있는 섹션을 상단 메뉴에 표시 (벤치마크: Linear·Stripe 계열) */
function initNavState() {
  const header = document.querySelector(".site-header");
  const links = [...document.querySelectorAll('.site-nav a[href^="#"]')];
  if (header) {
    const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }
  if (!links.length || !("IntersectionObserver" in window)) return;
  const map = new Map();
  links.forEach((a) => {
    const id = a.getAttribute("href").slice(1);
    const sec = document.getElementById(id);
    if (sec) map.set(sec, a);
  });
  if (!map.size) return;
  const visible = new Map();
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => visible.set(e.target, e.isIntersecting ? e.intersectionRatio : 0));
      let best = null;
      let bestRatio = 0;
      visible.forEach((ratio, sec) => {
        if (ratio > bestRatio) { bestRatio = ratio; best = sec; }
      });
      links.forEach((a) => a.removeAttribute("aria-current"));
      if (best && bestRatio > 0.12) map.get(best).setAttribute("aria-current", "true");
    },
    { rootMargin: "-96px 0px -45% 0px", threshold: [0, 0.12, 0.35, 0.6, 1] }
  );
  map.forEach((_, sec) => io.observe(sec));
}

document.addEventListener("DOMContentLoaded", () => {
  initTabs();
  initDropZones();
  initActions();
  initRoi();
  initTaxPanel();
  validateFiles();
  updateStatusText();
  renderAudit();
  initNavState();
  initHash();
});

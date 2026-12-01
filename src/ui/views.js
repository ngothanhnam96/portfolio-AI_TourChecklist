// Markup builders. Each one takes plain data and returns a string, so the
// whole interface is one render pass and there is no hidden DOM state.

import { DESTINATIONS, INTERESTS, seasonStrip } from "../core/destinations.js";
import { BUDGET_BANDS, DIETS, MOBILITY_LEVELS, PARTY_TYPES } from "../core/profile.js";
import { icon } from "./icons.js";
import { regionMapSvg, worldMapSvg } from "./worldmap.js";
import * as L from "./labels.js";

const esc = (text) => String(text ?? "")
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const SEASON_CLASS = {
  "lạnh": "s-cold", "mát": "s-cool", "dễ chịu": "s-good",
  "nóng": "s-warm", "rất nóng": "s-hot", "mưa nhiều": "s-wet",
};

/**
 * The twelve-month season strip for a destination. The one place in the
 * chrome, besides the map, that is allowed colour.
 * @param {object} destination A destination record.
 * @param {{axis?: boolean, best?: number[]}} [options] Show the month axis, and
 *   which months to mark as the best season.
 * @returns {string} HTML.
 * @example
 * card.insertAdjacentHTML("beforeend", stripHtml(destination, { axis: true }));
 */
export function stripHtml(destination, options = {}) {
  const strip = seasonStrip(destination);
  const best = new Set(options.best ?? destination.seasons.best);
  const cells = strip.map((month) => {
    const cls = SEASON_CLASS[month.label] ?? "s-good";
    const mark = best.has(month.month) ? " best" : "";
    return `<span class="cell ${cls}${mark}" title="Tháng ${month.month}: ${esc(month.label)}, cao khoảng ${month.high} °C"></span>`;
  }).join("");
  const axis = options.axis
    ? `<div class="strip-axis">${L.MONTHS.map((m) => `<span>${m}</span>`).join("")}</div>`
    : "";
  return `<div class="strip" role="img" aria-label="Khí hậu theo tháng, tháng một trước">${cells}</div>${axis}`;
}

/** The destination chooser screen. */
export function chooserView(state) {
  const query = state.query ?? "";
  const list = state.results;
  return `
  <section class="chooser">
    <div class="chooser-side">
      <h1 class="page-title">Chọn điểm đến</h1>
      <p class="lead">Công cụ đọc một bộ dữ liệu điểm đến tuyển chọn thủ công và một bộ quy tắc, rồi sinh cẩm nang năm giai đoạn cho đúng chuyến đi của bạn.</p>
      <div class="field-row">
        <label class="field" for="search">
          ${icon("search", 16)}
          <input id="search" type="search" placeholder="Tìm theo tên, nước hoặc khu vực" value="${esc(query)}" autocomplete="off" spellcheck="false">
        </label>
      </div>
      <p class="list-count">${list.length} trong ${DESTINATIONS.length} điểm đến</p>
      <ul class="dest-list">
        ${list.length ? list.map(destCard).join("") : `<li class="dest-empty">${icon("info", 16)} Không có điểm nào khớp “${esc(query)}”. Bộ dữ liệu chỉ có ${DESTINATIONS.length} điểm đến, và công cụ nói rõ khi nó không biết.</li>`}
      </ul>
    </div>
    <div class="chooser-map">
      <div class="map-head">
        <h2>${icon("map", 16)} Sơ đồ vị trí</h2>
        <p>Lưới đất liền được vẽ bằng code từ một danh sách ô toạ độ — đây là sơ đồ định vị, không phải bản đồ địa lý chính xác.</p>
      </div>
      <div class="map-wrap">${worldMapSvg(DESTINATIONS, { selected: state.hover ?? null })}</div>
      <div class="map-legend">
        <span class="lg-label">Dải mùa trên mỗi thẻ</span>
        <span class="lg"><i class="sw s-cold"></i>lạnh</span>
        <span class="lg"><i class="sw s-cool"></i>mát</span>
        <span class="lg"><i class="sw s-good"></i>dễ chịu</span>
        <span class="lg"><i class="sw s-warm"></i>nóng</span>
        <span class="lg"><i class="sw s-hot"></i>rất nóng</span>
        <span class="lg"><i class="sw s-wet"></i>mưa nhiều</span>
      </div>
      ${phasePreview()}
    </div>
  </section>`;
}

const PHASE_PREVIEW = [
  ["Chuẩn bị", "90 → 1 ngày trước", "Hộ chiếu, thị thực, tiêm phòng, bảo hiểm, SIM, ổ cắm, danh sách đồ mang theo sinh từ khí hậu và hoạt động"],
  ["Khi tới", "24 giờ đầu", "Đường từ sân bay, bẫy xe quen thuộc ở đây, đổi tiền, thẻ giao thông, việc cần làm ngay"],
  ["Mỗi ngày", "lịch từng ngày", "Lịch sinh từ danh sách điểm tham quan, lọc theo sở thích, giữ đúng nhịp của người đi, kèm phương án mưa"],
  ["Văn hoá và an toàn", "suốt chuyến", "Trang phục, ứng xử, các kiểu lừa riêng của nơi đó, số cấp cứu, luật khách hay vi phạm"],
  ["Trước khi về", "ngày cuối", "Hoàn thuế, thứ không được mang về, đồ đáng mua và mua ở đâu, giờ ra sân bay"],
];

function phasePreview() {
  return `
  <div class="preview">
    <h3>${icon("layers", 16)} Mỗi cẩm nang gồm năm giai đoạn</h3>
    <ol class="preview-list">
      ${PHASE_PREVIEW.map(([name, when, what], index) => `
        <li>
          <span class="preview-tab">${esc(name)}</span>
          <span class="preview-when">${esc(when)}</span>
          <span class="preview-what">${esc(what)}</span>
        </li>`).join("")}
    </ol>
  </div>`;
}

function destCard(destination) {
  const best = destination.seasons.best.slice().sort((a, b) => a - b);
  return `
  <li>
    <button class="dest-card" data-open="${destination.slug}" data-hover="${destination.slug}">
      <span class="dest-head">
        <span class="dest-name">${esc(destination.name)}</span>
        <span class="dest-country">${esc(destination.country)}</span>
      </span>
      <span class="dest-blurb">${esc(destination.blurb)}</span>
      ${stripHtml(destination)}
      <span class="dest-foot">
        <span>${icon("sun", 14)} mùa đẹp: tháng ${best.join(", ")}</span>
        <span>${icon("pin", 14)} ${destination.attractions.length} điểm</span>
        <span>${icon("wallet", 14)} ${destination.currency.code}</span>
      </span>
    </button>
  </li>`;
}

/** The generated brief screen. */
export function briefView(state) {
  const { brief, activePhase, ticked, printMode } = state;
  const phases = printMode ? brief.phases : brief.phases.filter((phase) => phase.id === activePhase);
  return `
  <section class="brief-shell${printMode ? " printing" : ""}">
    ${printMode ? "" : railHtml(brief, activePhase, ticked, state)}
    <article class="sheet">
      <span class="rings" aria-hidden="true">${"<i></i>".repeat(14)}</span>
      ${sheetHead(brief)}
      <div class="phase-body">
        ${phases.map((phase) => phaseBlock(phase, brief, ticked)).join("")}
      </div>
      ${resolutionsHtml(brief)}
    </article>
    ${printMode ? "" : folioHtml(brief, state)}
  </section>`;
}

function sheetHead(brief) {
  const destination = brief.destination;
  const summary = brief.summary;
  const festivals = summary.festivals.map((festival) => esc(festival.name)).join(" · ");
  return `
  <header class="sheet-head">
    <span class="stamp" aria-hidden="true">
      <span class="stamp-in">
        <b>${esc(destination.iso2)}</b>
        <small>rà soát</small>
        <small>${esc(brief.asOf)}</small>
      </span>
    </span>
    <p class="eyebrow">${icon("pin", 14)} ${esc(destination.country)} · ${esc(destination.region)} · ${esc(destination.tz)}</p>
    <h1>Cẩm nang ${esc(destination.name)}</h1>
    <p class="sheet-sub">${brief.profile.days} ngày · ${L.formatDate(summary.start)} → ${L.formatDate(summary.end)} · ${esc(L.WHO[brief.profile.who])} · xuất phát ${esc(brief.profile.origin)}</p>
    ${brief.match.kind !== "slug" ? `<p class="notice">${icon("info", 16)} ${esc(brief.match.note)}</p>` : ""}
    <dl class="facts">
      ${fact("temp", "Thời tiết", `${esc(summary.season.label)}, ${summary.season.high}° / ${summary.season.low}°${summary.inBestSeason ? " · đang trong mùa đẹp" : " · ngoài mùa đẹp"}`)}
      ${fact("ticket", "Thị thực", esc(summary.visa.note), true)}
      ${fact("plug", "Điện", `${destination.plugs.join(", ")} · ${esc(destination.voltage)}`)}
      ${fact("droplet", "Nước", esc(L.WATER[destination.water]))}
      ${fact("wallet", "Tiền", `${esc(destination.currency.name)} (${destination.currency.code}) · ${esc(L.CARDS[destination.cards])}`)}
      ${fact("language", "Ngôn ngữ", `${destination.languages.map(esc).join(", ")} · ${esc(L.ENGLISH[brief.destination.english ?? "common"] ?? "")}`)}
      ${fact("car", "Giao thông", `${esc(L.DRIVE[destination.drive])}`)}
      ${fact("hospital", "Cấp cứu", `${esc(destination.emergency.police)} · ${esc(destination.emergency.fire)} · ${esc(destination.emergency.ambulance)}`)}
      ${festivals ? fact("flag", "Trùng dịp", festivals) : ""}
    </dl>
    <p class="verify">${icon("alert", 16)} <span>${esc(brief.verify)}</span></p>
    <p class="counts">${brief.counts.total} mục · ${brief.counts.rulesFired}/${brief.counts.rulesTotal} quy tắc khớp · ${brief.counts.indicative} mục cần xác minh · ${brief.counts.bySource.dataset ?? 0} từ dữ liệu điểm đến</p>
  </header>`;
}

function fact(name, label, value, indicative = false) {
  return `<div class="fact"><dt>${icon(name, 16)} ${esc(label)}</dt><dd>${value}${indicative ? ' <span class="chip warn">cần xác minh</span>' : ""}</dd></div>`;
}

function railHtml(brief, activePhase, ticked, state) {
  const tabs = brief.phases.map((phase) => {
    const ids = phaseItemIds(phase);
    const done = ids.filter((id) => ticked.has(id)).length;
    const pct = ids.length ? Math.round((done / ids.length) * 100) : 0;
    return `
    <li>
      <button class="tab${phase.id === activePhase ? " on" : ""}" data-phase="${phase.id}" aria-current="${phase.id === activePhase}">
        <span class="tab-main">
          <span class="tab-name">${esc(phase.name)}</span>
          <span class="tab-note">${esc(phase.note)} · ${esc(phaseOffset(phase, brief))}</span>
        </span>
        <span class="tab-count"><b>${done}</b>/${ids.length}</span>
        <span class="tab-bar"><i style="width:${pct}%"></i></span>
      </button>
    </li>`;
  }).join("");

  const saved = state.trips.length
    ? state.trips.map((trip) => `
      <li class="saved-row${trip.id === state.activeTripId ? " on" : ""}">
        <button class="saved-open" data-trip="${esc(trip.id)}">
          ${icon("bookmark", 16)}
          <span><b>${esc(trip.name)}</b><small>${esc(trip.profile.dest)} · ${trip.ticked.length} đã tích</small></span>
        </button>
        <button class="icon-btn" data-drop="${esc(trip.id)}" aria-label="Xoá ${esc(trip.name)}">${icon("trash", 16)}</button>
      </li>`).join("")
    : `<li class="saved-none">Chưa lưu chuyến nào. Nút lưu nằm ở cột bên phải.</li>`;

  return `
  <aside class="rail">
    <h2 class="rail-head">${icon("tab", 16)} Giai đoạn</h2>
    <ol class="tabs">${tabs}</ol>
    <h2 class="rail-head">${icon("bookmark", 16)} Chuyến đã lưu</h2>
    <ul class="saved">${saved}</ul>
  </aside>`;
}

function phaseOffset(phase, brief) {
  if (phase.id === "prepare") return "−90 đến −1 ngày";
  if (phase.id === "arrival") return "ngày 1";
  if (phase.id === "daily") return `ngày 1–${brief.profile.days}`;
  if (phase.id === "culture") return "suốt chuyến";
  return `ngày ${brief.profile.days}`;
}

function phaseItemIds(phase) {
  if (phase.id === "daily") {
    return (phase.days ?? []).flatMap((day) => day.stops.map((stop) => `day${day.index}-${stop.id}`));
  }
  return phase.items.map((item) => item.id);
}

function phaseBlock(phase, brief, ticked) {
  let body;
  if (phase.id === "prepare") body = countdownHtml(phase, ticked);
  else if (phase.id === "daily") body = daysHtml(phase, ticked);
  else body = `<div class="items">${phase.items.map((item) => itemHtml(item, ticked)).join("")}</div>`;
  return `
  <section class="phase-block" id="phase-${phase.id}">
    <h2 class="phase-title"><span class="phase-tab">${esc(phase.name)}</span><small>${esc(phase.note)} · ${phase.count} ${phase.id === "daily" ? "ngày" : "mục"}</small></h2>
    ${body}
  </section>`;
}

function countdownHtml(phase, ticked) {
  const live = phase.buckets.filter((bucket) => bucket.count > 0);
  return `
  <div class="countdown">
    ${live.map((bucket) => {
      const done = bucket.items.filter((item) => ticked.has(item.id)).length;
      return `
      <div class="cd-step">
        <div class="cd-mark">
          <span class="cd-dot${done === bucket.count ? " full" : ""}"></span>
          <span class="cd-line"></span>
        </div>
        <div class="cd-body">
          <div class="cd-head">
            <b>${esc(bucket.label)}</b>
            <span class="cd-date">${L.formatDate(bucket.date)}</span>
            <span class="cd-count">${done}/${bucket.count}</span>
          </div>
          <div class="items">${bucket.items.map((item) => itemHtml(item, ticked)).join("")}</div>
        </div>
      </div>`;
    }).join("")}
  </div>`;
}

function daysHtml(phase, ticked) {
  const notes = (phase.notes ?? []).length
    ? `<p class="notice">${icon("info", 16)} ${phase.notes.map(esc).join(" ")}</p>`
    : "";
  return notes + `<div class="days">${(phase.days ?? []).map((day) => dayHtml(day, ticked)).join("")}</div>`;
}

function dayHtml(day, ticked) {
  const stops = day.stops.length
    ? day.stops.map((stop) => {
      const id = `day${day.index}-${stop.id}`;
      return `
      <li class="stop">
        ${tickHtml(id, ticked)}
        <span class="stop-time">${stop.start}<small>${stop.end}</small></span>
        <span class="stop-body">
          <span class="stop-name">${esc(stop.name)}</span>
          <span class="stop-meta">
            <span>${icon("clock", 14)} ${stop.minutes} phút</span>
            <span>${icon("car", 14)} di chuyển ${stop.travelMinutes} phút</span>
            <span>${icon("wallet", 14)} mức giá ${stop.costBand}/3</span>
            ${stop.indoor ? `<span>${icon("rain", 14)} trong nhà</span>` : ""}
            ${stop.kmFromCentre > 2 ? `<span>${icon("pin", 14)} ${stop.kmFromCentre} km từ trung tâm</span>` : ""}
          </span>
        </span>
      </li>`;
    }).join("")
    : `<li class="stop stop-empty">${icon("info", 16)} Để trống — xem ghi chú bên dưới</li>`;

  return `
  <section class="day">
    <header class="day-head">
      <span class="day-no">Ngày ${day.index}</span>
      <span class="day-date">${L.formatDate(day.date)} · ${esc(day.weekdayName)}</span>
      <span class="day-load">${Math.round(day.minutes / 60 * 10) / 10} giờ kín lịch</span>
    </header>
    <ul class="stops">${stops}</ul>
    <div class="day-side">
      ${day.rainPlan ? `<p class="day-alt">${icon("rain", 14)} <b>Mưa thì đổi sang</b> ${esc(day.rainPlan.name)} — ${day.rainPlan.minutes} phút, trong nhà</p>` : ""}
      ${day.food.length ? `<p class="day-food">${icon("utensils", 14)} <b>Món nên thử</b> ${day.food.map((dish) => esc(dish.name)).join(" · ")}</p>` : ""}
      ${day.food.filter((dish) => dish.careful).map((dish) => `<p class="day-care">${icon("alert", 14)} ${esc(dish.name)}: ${esc(dish.careful)}</p>`).join("")}
      ${day.foodNote ? `<p class="day-care">${icon("info", 14)} ${esc(day.foodNote)}</p>` : ""}
      ${day.note ? `<p class="day-note">${icon("info", 14)} ${esc(day.note)}</p>` : ""}
    </div>
  </section>`;
}

function tickHtml(id, ticked) {
  const on = ticked.has(id);
  return `<label class="tick"><input type="checkbox" data-tick="${esc(id)}"${on ? " checked" : ""}><span class="box">${icon("check", 14)}</span></label>`;
}

function itemHtml(item, ticked) {
  const indicative = item.tags.includes("cần xác minh");
  const tags = item.tags.filter((tag) => tag !== "cần xác minh");
  return `
  <div class="item${ticked.has(item.id) ? " done" : ""}" data-item="${esc(item.id)}">
    ${tickHtml(item.id, ticked)}
    <div class="item-body">
      <p class="item-title">${esc(item.title)}</p>
      <p class="item-meta">
        <span class="chip">${esc(L.SOURCE[item.source] ?? item.source)}</span>
        ${indicative ? '<span class="chip warn">cần xác minh</span>' : ""}
        ${tags.map((tag) => `<span class="tag">${esc(tag)}</span>`).join("")}
      </p>
      <details class="why">
        <summary>Vì sao ${icon("down", 14)}</summary>
        <div class="why-body">
          <p>${esc(item.why)}</p>
          ${item.detail?.length ? `<ul>${item.detail.map((line) => `<li>${esc(line)}</li>`).join("")}</ul>` : ""}
        </div>
      </details>
    </div>
  </div>`;
}

function resolutionsHtml(brief) {
  if (!brief.resolutions.length) return "";
  return `
  <section class="phase-block resolutions">
    <h2 class="phase-title"><span class="phase-tab">Bộ quy tắc đã quyết gì</span><small>${brief.resolutions.length} xung đột đã giải</small></h2>
    <ul class="res-list">
      ${brief.resolutions.map((entry) => `<li><b>${esc(entry.conflict)}</b> — giữ <code>${esc(entry.winner)}</code>, bỏ <code>${esc(entry.loser)}</code>. ${esc(entry.reason)}</li>`).join("")}
    </ul>
  </section>`;
}

function folioHtml(brief, state) {
  const destination = DESTINATIONS.find((entry) => entry.slug === brief.destination.slug);
  const profile = brief.profile;
  return `
  <aside class="folio">
    <div class="folio-map">
      ${regionMapSvg(destination)}
      <div class="folio-map-foot">
        <b>${esc(destination.name)}</b>
        <span>${destination.lat.toFixed(2)}, ${destination.lon.toFixed(2)} · <code>${esc(destination.slug)}</code></span>
        ${stripHtml(destination, { axis: true })}
        <small>${esc(destination.seasons.note)}</small>
      </div>
    </div>

    <form class="profile-form" id="profileForm">
      <h2 class="folio-head">${icon("users", 16)} Hồ sơ chuyến đi</h2>

      <fieldset>
        <legend>Thời gian</legend>
        <div class="grid2">
          <label class="lf"><span>Ngày bắt đầu</span><input type="date" name="start" value="${esc(profile.start)}"></label>
          <label class="lf"><span>Số ngày</span><input type="number" name="days" min="1" max="30" value="${profile.days}"></label>
        </div>
      </fieldset>

      <fieldset>
        <legend>Ai đi</legend>
        <div class="grid2">
          <label class="lf"><span>Thành phần</span><select name="who">${PARTY_TYPES.map((key) => `<option value="${key}"${key === profile.who ? " selected" : ""}>${esc(L.WHO[key])}</option>`).join("")}</select></label>
          <label class="lf"><span>Đi lại</span><select name="mobility">${MOBILITY_LEVELS.map((key) => `<option value="${key}"${key === profile.mobility ? " selected" : ""}>${esc(L.MOBILITY[key])}</option>`).join("")}</select></label>
        </div>
      </fieldset>

      <fieldset>
        <legend>Xuất phát</legend>
        <div class="grid2">
          <label class="lf"><span>Quốc tịch hộ chiếu</span><select name="origin">${L.ORIGINS.map(([code, name]) => `<option value="${code}"${code === profile.origin ? " selected" : ""}>${esc(name)}</option>`).join("")}</select></label>
          <label class="lf"><span>Hộ chiếu còn (tháng)</span><input type="number" name="passportMonths" min="0" max="120" value="${profile.passportMonths}"></label>
        </div>
      </fieldset>

      <fieldset>
        <legend>Sở thích</legend>
        <div class="chips">${INTERESTS.map((tag) => `<label class="chip-toggle"><input type="checkbox" name="interests" value="${tag}"${profile.interests.includes(tag) ? " checked" : ""}><span>${esc(L.INTEREST[tag])}</span></label>`).join("")}</div>
      </fieldset>

      <fieldset>
        <legend>Ăn uống</legend>
        <div class="chips">${DIETS.map((tag) => `<label class="chip-toggle"><input type="checkbox" name="diet" value="${tag}"${profile.diet.includes(tag) ? " checked" : ""}><span>${esc(L.DIET[tag])}</span></label>`).join("")}</div>
      </fieldset>

      <fieldset>
        <legend>Khác</legend>
        <div class="chips">${BUDGET_BANDS.map((key) => `<label class="chip-toggle"><input type="radio" name="budget" value="${key}"${key === profile.budget ? " checked" : ""}><span>${esc(L.BUDGET[key])}</span></label>`).join("")}</div>
        <label class="chip-toggle wide"><input type="checkbox" name="driving"${profile.driving ? " checked" : ""}><span>Tự lái xe</span></label>
      </fieldset>
    </form>

    <div class="folio-actions">
      <h2 class="folio-head">${icon("download", 16)} Mang cẩm nang đi</h2>
      <div class="btn-row">
        <button class="btn primary" data-act="print">${icon("printer", 16)} Bản in</button>
        <button class="btn" data-act="md">${icon("download", 16)} Markdown</button>
        <button class="btn" data-act="json">${icon("download", 16)} JSON</button>
        <button class="btn" data-act="copy">${icon("copy", 16)} Sao chép</button>
        <button class="btn" data-act="link">${icon("link", 16)} Sao chép liên kết</button>
        <button class="btn" data-act="save">${icon("bookmark", 16)} Lưu chuyến</button>
      </div>
      <p class="folio-note" id="actionNote" role="status"></p>
      <p class="folio-note">Dữ liệu tuyển chọn thủ công, không gọi ra mạng. Các mục đã tích được lưu trong trình duyệt của bạn.</p>
    </div>
  </aside>`;
}

/** The top bar's right-hand side, which changes per screen. */
export function topbarHtml(state) {
  if (state.view !== "brief") {
    return `<span class="top-meta">${DESTINATIONS.length} điểm đến · dữ liệu rà soát ${esc(state.asOf)}</span>`;
  }
  return `
    <button class="btn ghost" data-act="back">${icon("back", 16)} Đổi điểm đến</button>
    <span class="top-meta">${esc(state.brief.destination.name)} · ${state.brief.profile.days} ngày</span>`;
}

/** The footer line, which carries the honesty note. */
export function footerHtml(state) {
  return `<span>${icon("shield", 14)} Bộ dữ liệu tuyển chọn thủ công, rà soát ${esc(state.asOf)}. Không có lời gọi mạng nào khi chạy.</span>
  <span>${icon("grid", 14)} Nhân bản mã nguồn mở theo giấy phép MIT · ngothanhnam96</span>`;
}

/** The printable banner shown above the sheet in print mode. */
export function printBar() {
  return `<div class="printbar">
    <button class="btn primary" data-act="doprint">${icon("printer", 16)} In ngay</button>
    <button class="btn" data-act="unprint">${icon("x", 16)} Về bản làm việc</button>
    <span class="top-meta">Bản in gộp cả năm giai đoạn, mỗi giai đoạn sang trang mới</span>
  </div>`;
}

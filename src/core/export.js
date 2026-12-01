// Turning a brief into something a guide can hand over: Markdown for a
// document, JSON for another system.

/**
 * Render a brief as Markdown. Ticked item ids are rendered as checked boxes so
 * a half-finished checklist exports as a half-finished checklist.
 * @param {object} brief A brief from `generateBrief`.
 * @param {{ticked?: string[]}} [options] Ids the traveller has ticked.
 * @returns {string} Markdown text ending in a newline.
 * @throws {TypeError} When `brief` has no `phases`.
 * @example
 * toMarkdown(brief, { ticked: ["passport-validity"] }).split("\n")[0];
 * // "# Cẩm nang Hà Nội — 5 ngày"
 */
export function toMarkdown(brief, options = {}) {
  if (!brief || !Array.isArray(brief.phases)) {
    throw new TypeError("toMarkdown: brief.phases is required");
  }
  const ticked = new Set(options.ticked ?? []);
  const box = (id) => (ticked.has(id) ? "[x]" : "[ ]");
  const lines = [];

  lines.push(`# Cẩm nang ${brief.destination.name} — ${brief.profile.days} ngày`);
  lines.push("");
  lines.push(`${brief.destination.blurb}`);
  lines.push("");
  lines.push(`- Ngày đi: ${brief.summary.start} (${brief.summary.startWeekday}) đến ${brief.summary.end}`);
  lines.push(`- Khách: ${brief.profile.who}, xuất phát từ ${brief.profile.origin}, ngân sách ${brief.profile.budget}`);
  lines.push(`- Sở thích: ${brief.profile.interests.join(", ") || "không chọn"}`);
  lines.push(`- Thời tiết trung bình: ${brief.summary.season.label}, cao khoảng ${brief.summary.season.high} °C, thấp khoảng ${brief.summary.season.low} °C`);
  lines.push(`- Thị thực (${brief.summary.visa.region}): ${brief.summary.visa.note}`);
  if (brief.summary.festivals.length) {
    lines.push(`- Trùng dịp: ${brief.summary.festivals.map((f) => f.name).join("; ")}`);
  }
  lines.push(`- Dữ liệu tuyển chọn thủ công, rà soát ${brief.asOf}`);
  lines.push("");
  lines.push(`> ${brief.verify}`);
  lines.push("");

  for (const phase of brief.phases) {
    lines.push(`## ${phase.name} — ${phase.note}`);
    lines.push("");
    if (phase.buckets) {
      for (const bucket of phase.buckets) {
        if (!bucket.items.length) continue;
        lines.push(`### ${bucket.label} (${bucket.date})`);
        lines.push("");
        for (const item of bucket.items) lines.push(...itemLines(item, box));
        lines.push("");
      }
    } else if (phase.id === "daily") {
      for (const day of phase.days ?? []) {
        lines.push(`### Ngày ${day.index} — ${day.date} (${day.weekdayName})`);
        lines.push("");
        if (!day.stops.length) lines.push("- Ngày để trống");
        for (const stop of day.stops) {
          lines.push(`- ${box(`day${day.index}-${stop.id}`)} **${stop.start}–${stop.end}** ${stop.name} — ${stop.minutes} phút, di chuyển ${stop.travelMinutes} phút, mức giá ${stop.costBand}/3${stop.indoor ? ", trong nhà" : ""}`);
        }
        if (day.rainPlan) lines.push(`- Mưa thì đổi sang: ${day.rainPlan.name} (${day.rainPlan.minutes} phút, trong nhà)`);
        if (day.food.length) {
          lines.push(`- Món nên thử: ${day.food.map((dish) => dish.name).join("; ")}`);
          for (const dish of day.food.filter((d) => d.careful)) lines.push(`  - Để ý — ${dish.name}: ${dish.careful}`);
        }
        if (day.foodNote) lines.push(`- ${day.foodNote}`);
        if (day.note) lines.push(`- ${day.note}`);
        lines.push("");
      }
    } else {
      for (const item of phase.items) lines.push(...itemLines(item, box));
      lines.push("");
    }
  }

  if (brief.resolutions.length) {
    lines.push("## Ghi chú của bộ quy tắc");
    lines.push("");
    for (const resolution of brief.resolutions) {
      lines.push(`- Bỏ "${resolution.loser}" vì xung đột "${resolution.conflict}": ${resolution.reason}`);
    }
    lines.push("");
  }

  lines.push("---");
  lines.push("");
  lines.push(`Sinh bởi Cẩm Nang Điểm Đến. ${brief.counts.total} mục, ${brief.counts.rulesFired}/${brief.counts.rulesTotal} quy tắc khớp.`);
  lines.push("");
  return lines.join("\n");
}

function itemLines(item, box) {
  const lines = [`- ${box(item.id)} **${item.title}**${item.when ? ` _(${item.when})_` : ""}`];
  if (item.why) lines.push(`  - ${item.why}`);
  for (const detail of item.detail ?? []) lines.push(`  - ${detail}`);
  if (item.tags.includes("cần xác minh")) lines.push("  - Mục tham khảo — cần xác minh với nguồn chính thức");
  return lines;
}

/**
 * Render a brief as a JSON string, dropping the parts that only matter inside
 * the engine so the output stays a clean document.
 * @param {object} brief A brief from `generateBrief`.
 * @param {{ticked?: string[], pretty?: boolean}} [options] Ticked ids to embed,
 *   and whether to indent. Defaults to indented.
 * @returns {string} JSON text.
 * @throws {TypeError} When `brief` is not an object.
 * @example
 * JSON.parse(toJson(brief)).counts.total;
 */
export function toJson(brief, options = {}) {
  if (!brief || typeof brief !== "object") throw new TypeError("toJson: brief must be an object");
  const payload = {
    version: brief.version,
    asOf: brief.asOf,
    verify: brief.verify,
    profile: brief.profile,
    destination: brief.destination,
    match: brief.match,
    summary: brief.summary,
    counts: brief.counts,
    indicative: brief.indicative,
    resolutions: brief.resolutions,
    ticked: options.ticked ?? [],
    phases: brief.phases.map((phase) => ({
      id: phase.id,
      name: phase.name,
      note: phase.note,
      items: phase.items.map((item) => ({
        id: item.id,
        phase: item.phase,
        bucket: item.bucket,
        title: item.title,
        why: item.why,
        when: item.when,
        priority: item.priority,
        tags: item.tags,
        source: item.source,
        detail: item.detail ?? null,
      })),
      buckets: phase.buckets?.map((bucket) => ({
        days: bucket.days, label: bucket.label, date: bucket.date,
        items: bucket.items.map((item) => item.id),
      })) ?? null,
      days: phase.days ?? null,
    })),
  };
  return JSON.stringify(payload, null, options.pretty === false ? 0 : 2);
}

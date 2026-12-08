export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

export function safeAvatarUrl(value) {
  if (typeof value !== "string" || !value.trim()) return "";
  try {
    const url = new URL(value, globalThis.location?.href ?? "https://example.invalid/");
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) return "";
    return url.href;
  } catch { return ""; }
}

function yearOf(value) {
  const match = String(value ?? "").match(/(\d{4})/);
  return match ? match[1] : "";
}
function cardYears(data) {
  const born = yearOf(data.birthday), died = yearOf(data["death date"]);
  if (died) return (born || "?") + " – " + died;
  return born || String(data.birthday ?? "");
}
function cardHue(text) { let h = 0; for (const c of String(text)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; }

/** Tree card: photo (or initials), name and life years. Everything is escaped text.
 *  opts.meId marks the viewer's own card with a small tag (opts.meLabel);
 *  opts.pathIds marks the people linking the viewer to the selected person. */
export function createCanonicalCardHtml(datum, opts = {}) {
  const person = datum?.data?.data ? datum.data : datum;
  const data = person?.data ?? {};
  const name = [data["first name"], data["last name"]].filter(Boolean).join(" ") || "Unnamed person";
  const initials = ((data["first name"] ?? "").trim()[0] ?? "") + ((data["last name"] ?? "").trim()[0] ?? "");
  const avatar = safeAvatarUrl(data.avatar);
  const years = cardYears(data);
  const deceased = person?.living === false || Boolean(data["death date"]);
  const noGender = data.gender !== "M" && data.gender !== "F";
  const isMe = Boolean(opts.meId) && person?.id === opts.meId;
  const onPath = !isMe && Boolean(opts.pathIds?.has?.(person?.id));
  // Role relative to the selected person: parent, partner or child, with its word ("otac", "kći"...).
  const role = opts.roles?.get?.(person?.id);
  const tag = [isMe ? (opts.meLabel ?? "Me") : "", role?.label ?? ""].filter(Boolean).join(" · ");
  return '<div class="card-inner card-rect personal-tree-card' + (deceased ? " is-deceased" : "") + (noGender ? " no-gender" : "") + (isMe ? " is-me" : "") + (onPath ? " is-path" : "")
    + (role ? " rel-" + role.kind : "") + '">'
    + (avatar ? '<img class="personal-tree-avatar" referrerpolicy="no-referrer" alt="" src="' + escapeHtml(avatar) + '">'
      : '<span class="personal-tree-avatar av-initials" style="--h:' + cardHue(person?.id ?? name) + '" aria-hidden="true">' + escapeHtml(initials.toUpperCase() || "?") + '</span>')
    + '<span class="personal-tree-text"><strong>' + escapeHtml(name) + '</strong>'
    + (years ? '<span>' + (deceased ? "† " : "") + escapeHtml(years) + '</span>' : "")
    + (noGender && opts.noGenderLabel ? '<span class="ng-note">' + escapeHtml(opts.noGenderLabel) + '</span>' : "")
    + '</span></div>'
    // A folder tab on the card's top edge (outside the clipped card face), joined to the role outline.
    + (tag ? '<span class="card-tab' + (role ? " tab-" + role.kind : " tab-me") + '">' + escapeHtml(tag) + '</span>' : "");
}

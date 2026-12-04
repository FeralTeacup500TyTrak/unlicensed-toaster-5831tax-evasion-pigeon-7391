"use strict";

const groups = window.isaacCatalogue;
const key = "chairmode-isaac-i-weg-v1";
const container = document.getElementById("categories");
const search = document.getElementById("search");
const removedOnly = document.getElementById("removed-only");
const total = document.getElementById("total");
const status = document.getElementById("status");
const rows = new Map();
const sections = new Map();
const characters = groups.find(group => group.id === "character").entries;

let removed = new Set();
let storageWarning = "";
try {
  const saved = JSON.parse(localStorage.getItem(key) || "[]");
  if (Array.isArray(saved)) removed = new Set(saved);
} catch (_) {
  storageWarning = "Saved checkmarks could not be loaded.";
}

function createIcon(entry) {
  const icon = document.createElement("span");
  icon.className = "icon";
  icon.setAttribute("aria-hidden", "true");
  if (typeof entry.icon === "string") {
    const image = new Image();
    image.alt = "";
    image.loading = "lazy";
    image.src = entry.icon;
    image.addEventListener("error", () => { icon.textContent = entry.glyph || "✦"; }, { once: true });
    icon.append(image);
  } else if (entry.icon) {
    const [url, x, y, width, height, scale] = entry.icon;
    const sprite = document.createElement("span");
    sprite.className = "sprite";
    sprite.style.cssText = `background-image:url("${url}");background-position:-${x}px -${y}px;width:${width}px;height:${height}px;--icon-scale:${scale}`;
    icon.append(sprite);
  } else {
    icon.textContent = entry.glyph || "✦";
  }
  return icon;
}

for (const group of groups) {
  const section = document.createElement("details");
  section.className = "category";
  section.dataset.category = group.id;
  const heading = document.createElement("summary");
  const title = document.createElement("span");
  const count = document.createElement("span");
  title.textContent = group.name;
  count.className = "count";
  heading.append(title, count);
  const items = document.createElement("div");
  items.className = "items";
  for (const entry of group.entries) {
    const id = `${group.id}:${entry.id}`;
    const row = document.createElement("label");
    row.className = "entry";
    const name = document.createElement("span");
    name.className = "name";
    name.textContent = entry.name;
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.setAttribute("aria-label", `Mark ${entry.name} as removed`);
    checkbox.addEventListener("change", () => {
      if (checkbox.checked) removed.add(id);
      else removed.delete(id);
      try {
        localStorage.setItem(key, JSON.stringify([...removed]));
        storageWarning = "";
      } catch (_) {
        storageWarning = "Checkmarks cannot be saved in this browser.";
      }
      update();
    });
    row.append(createIcon(entry), name, checkbox);
    items.append(row);
    rows.set(id, { row, checkbox, entry });
  }
  section.append(heading, items);
  container.append(section);
  sections.set(group.id, { section, count });
}

removed = new Set([...removed].filter(id => rows.has(id)));

function update(showMatchingSections = false) {
  const query = search.value.trim().toLowerCase();
  const lastCharacter = characters.filter(entry => !removed.has(`character:${entry.id}`)).length <= 1;
  let visibleCount = 0;
  for (const group of groups) {
    const { section, count } = sections.get(group.id);
    let shown = 0;
    let checked = 0;
    for (const entry of group.entries) {
      const id = `${group.id}:${entry.id}`;
      const { row, checkbox } = rows.get(id);
      checkbox.checked = removed.has(id);
      checkbox.disabled = group.id === "character" && lastCharacter && !checkbox.checked;
      row.title = checkbox.disabled ? "At least one character must remain playable." : "";
      if (group.id === "shopupgrade") {
        const adjacentTier = entry.id + (checkbox.checked ? -1 : 1);
        const adjacentChecked = removed.has(`shopupgrade:${adjacentTier}`);
        checkbox.disabled = checkbox.checked
          ? adjacentChecked
          : entry.id < 4 && !adjacentChecked;
        row.title = checkbox.disabled ? "Shop upgrades are removed from tier 4 down to tier 1." : "";
      }
      row.hidden = (removedOnly.checked && !checkbox.checked)
        || Boolean(query && !entry.name.toLowerCase().includes(query) && !group.name.toLowerCase().includes(query));
      shown += Number(!row.hidden);
      checked += Number(checkbox.checked);
    }
    const limit = group.entries.length - Number(group.id === "character");
    count.textContent = `${checked} / ${limit} removed`;
    section.hidden = shown === 0;
    if (showMatchingSections && (query || removedOnly.checked) && shown) section.open = true;
    visibleCount += shown;
  }
  total.textContent = `${removed.size} / ${rows.size - 1} removed`;
  status.textContent = [storageWarning, visibleCount ? "" : "No matching entries."].filter(Boolean).join(" ");
}

search.addEventListener("input", () => update(true));
removedOnly.addEventListener("change", () => update(true));
update();

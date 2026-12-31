const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = (id) => document.getElementById(id);
const iso = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parse = (s) => new Date(s + "T00:00");
const addDays = (s, n) => {
  const d = parse(s);
  d.setDate(d.getDate() + n);
  return iso(d);
};
const money = (n) => "₹" + n.toLocaleString("en-IN");
const covers = (b, day) =>
  day >= b.start_date && day < addDays(b.start_date, b.days);
const status = (b, day) =>
  b.paid ? "green" : day < iso(new Date()) ? "red" : "blue";

let bookings = [],
  selected = iso(new Date()),
  view = parse(selected),
  editing = null,
  tapped = null;
view.setDate(1);

async function load() {
  const all = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db
      .from("bookings")
      .select("*")
      .order("start_date")
      .order("id")
      .range(from, from + 999);
    if (error)
      return ($("msg").textContent =
        "Could not load bookings: " + error.message);
    all.push(...data);
    if (data.length < 1000) break;
  }
  bookings = all;
  $("msg").textContent = "";
  render();
}

function render() {
  $("title").textContent = view.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
  const grid = $("grid");
  grid.innerHTML =
    ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]
      .map((d) => `<span>${d}</span>`)
      .join("") + "<span></span>".repeat(view.getDay());
  const count = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  for (let n = 1; n <= count; n++) {
    const day = iso(new Date(view.getFullYear(), view.getMonth(), n));
    const found = bookings
      .filter((b) => covers(b, day))
      .map((b) => status(b, day));
    const color = ["red", "blue", "green"].find((c) => found.includes(c)) || "";
    const el = document.createElement("button");
    el.className = `day ${color} ${day === selected ? "sel" : ""} ${day === iso(new Date()) ? "today" : ""}`;
    el.textContent = n;
    el.setAttribute("aria-label", `${day} ${color}`);
    el.onclick = () => {
      const again = day === tapped;
      selected = tapped = day;
      render();
      if (!found.length || again) openForm(null);
    };
    grid.append(el);
  }
  $("dayTitle").textContent = parse(selected).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
  const list = $("list");
  list.replaceChildren();
  for (const b of bookings.filter((b) => covers(b, selected))) {
    const el = document.createElement("button");
    el.className = "item " + status(b, selected);
    el.textContent = `${b.rented_to}, ${money(+b.rent)}, ${b.days} day(s), ${b.paid ? "paid" : "not paid"}. Tap to edit`;
    el.onclick = () => openForm(b);
    list.append(el);
  }
  if (list.children.length)
    list.append("Tap the date again to add another booking.");
  if (!list.children.length)
    list.textContent = "No bookings. Tap the date to book it.";
  earnings();
}

let period = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

function totals(prefix) {
  const rows = bookings.filter((b) => b.start_date.startsWith(prefix));
  const add = (list) =>
    list.reduce((t, b) => t + Math.round(b.rent * 100), 0) / 100;
  return { got: add(rows.filter((b) => b.paid)), all: add(rows) };
}

function stats(id, prefix) {
  const { got, all } = totals(prefix);
  $(id).innerHTML =
    `<div class="stats"><div><span>Received</span><b>${money(got)}</b></div><div><span>Expected</span><b>${money(all)}</b></div></div>
    <div class="meter"><i style="width:${all ? (got / all) * 100 : 0}%"></i></div>`;
}

function earnings() {
  const month = iso(period).slice(0, 7),
    year = month.slice(0, 4);
  $("mTitle").textContent = period.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
  $("yTitle").textContent = year;
  stats("allStats", "");
  stats("mStats", month);
  stats("yStats", year);
  const keys = [...Array(12)].map(
    (_, i) => `${year}-${String(i + 1).padStart(2, "0")}`,
  );
  const data = keys.map(totals),
    max = Math.max(1, ...data.map((d) => d.all));
  $("chart").replaceChildren(
    ...data.map((d, i) => {
      const el = document.createElement("button");
      el.className = keys[i] === month ? "on" : "";
      el.setAttribute(
        "aria-label",
        `${keys[i]}: received ${money(d.got)} of ${money(d.all)}`,
      );
      el.innerHTML = `<div class="bar"><i style="height:${(d.all / max) * 100}%"><u style="height:${d.all ? (d.got / d.all) * 100 : 0}%"></u></i></div>${"JFMAMJJASOND"[i]}`;
      el.onclick = () => {
        period = new Date(+year, i, 1);
        earnings();
      };
      return el;
    }),
  );
}

document.querySelectorAll("[data-m],[data-y]").forEach(
  (btn) =>
    (btn.onclick = () => {
      period.setFullYear(
        period.getFullYear() + +(btn.dataset.y || 0),
        period.getMonth() + +(btn.dataset.m || 0),
        1,
      );
      earnings();
    }),
);

function openForm(b) {
  editing = b;
  const f = $("form").elements;
  $("formTitle").textContent = b ? "Edit booking" : "New booking";
  f.start_date.value = b ? b.start_date : selected;
  f.days.value = b ? b.days : 1;
  f.rented_to.value = b ? b.rented_to : "";
  f.rent.value = b ? b.rent : "";
  f.paid.checked = b ? b.paid : false;
  $("del").hidden = !b;
  $("formMsg").textContent = "";
  $("dlg").showModal();
}

$("form").onsubmit = async (e) => {
  e.preventDefault();
  const f = e.target.elements;
  const row = {
    start_date: f.start_date.value,
    days: +f.days.value,
    rented_to: f.rented_to.value.trim(),
    rent: +f.rent.value,
    paid: f.paid.checked,
  };
  const clash = bookings.some(
    (b) =>
      b.id !== editing?.id &&
      b.start_date < addDays(row.start_date, row.days) &&
      row.start_date < addDays(b.start_date, b.days),
  );
  if (clash && !confirm("These dates overlap another booking. Save anyway?"))
    return;
  $("save").disabled = true;
  const { error } = editing
    ? await db.from("bookings").update(row).eq("id", editing.id)
    : await db.from("bookings").insert(row);
  $("save").disabled = false;
  if (error) return ($("formMsg").textContent = "Not saved: " + error.message);
  selected = row.start_date;
  view = parse(selected);
  view.setDate(1);
  $("dlg").close();
  load();
};

$("del").onclick = async () => {
  if (!confirm("Delete this booking?")) return;
  const { error } = await db.from("bookings").delete().eq("id", editing.id);
  if (error)
    return ($("formMsg").textContent = "Not deleted: " + error.message);
  $("dlg").close();
  load();
};
$("cancel").onclick = () => $("dlg").close();
$("prev").onclick = () => {
  view.setMonth(view.getMonth() - 1);
  render();
};
$("next").onclick = () => {
  view.setMonth(view.getMonth() + 1);
  render();
};
document.querySelectorAll("nav button").forEach(
  (btn) =>
    (btn.onclick = () => {
      document
        .querySelectorAll("nav button")
        .forEach((x) => x.classList.toggle("primary", x === btn));
      ["calView", "earnView"].forEach(
        (v) => ($(v).hidden = v !== btn.dataset.v),
      );
    }),
);

$("login").onsubmit = async (e) => {
  e.preventDefault();
  const { error } = await db.auth.signInWithPassword({
    email: $("email").value,
    password: $("password").value,
  });
  $("msg").textContent = error ? error.message : "";
};
$("out").onclick = () => db.auth.signOut();
db.auth.onAuthStateChange((_, session) => {
  $("login").hidden = !!session;
  $("app").hidden = !session;
  if (session) setTimeout(load);
  else bookings = [];
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && !$("app").hidden) load();
});

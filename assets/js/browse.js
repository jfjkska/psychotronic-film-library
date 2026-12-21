// Enhance the static shelf while retaining its existing section links.
(() => {
  const films = JSON.parse(document.querySelector("#catalogue").textContent);
  // Tags are grouped into the genres that have their own page.
  const pages = JSON.parse(document.querySelector("#genre-pages").textContent);
  const genreName = Object.fromEntries(
    Object.entries(pages.genre).map(([name, url]) => [url, name]),
  );
  const directory = document.querySelector("#directory");
  const group = directory.querySelector("#group");
  const initial = directory.querySelector("#initial");
  const list = directory.querySelector(".list");
  const fields = {
    Titles: (f) => [f.title],
    Genres: (f) => [
      ...new Set(
        (f.genres || []).map((g) => genreName[pages.tag[g.toLowerCase()]]),
      ),
    ],
    Directors: (f) => [f.director],
    Decades: (f) => [Math.floor(f.year / 10) * 10 + "s"],
    Countries: (f) => (f.country || "").split(/\s*[,/;]\s*/),
  };
  const params = {
    Directors: "q",
    Decades: "decade",
    Countries: "country",
  };
  const first = (name) => (/^\d/.test(name) ? "0–9" : name[0].toUpperCase());
  function options(select, container, values, current) {
    select.replaceChildren();
    container.replaceChildren();
    for (const value of values) {
      select.add(new Option(value === "All" ? "All letters" : value, value));
      const button = document.createElement("button");
      button.textContent = value;
      button.classList.toggle("active", value === current);
      button.setAttribute("aria-pressed", value === current);
      button.onclick = () => {
        select.value = value;
        select.dispatchEvent(new Event("change"));
        container.children[select.selectedIndex].focus({ preventScroll: true });
      };
      container.append(button);
    }
    select.value = current;
  }
  function render() {
    const legacy =
      location.hash && !["#a-to-z", "#main"].includes(location.hash);
    directory.hidden = Boolean(legacy);
    document.querySelector("#shelf-fallback").hidden = !legacy;
    if (legacy) return;
    const url = new URL(location.href);
    let key = url.searchParams.get("by");
    if (!Object.keys(fields).includes(key)) key = "Titles";
    const rows = films.flatMap((f) =>
      fields[key](f)
        .filter(Boolean)
        .map((name) => ({ name, f })),
    );
    const items =
      key === "Titles"
        ? rows
        : [...new Map(rows.map((r) => [r.name, r])).values()];
    items.sort((a, b) => a.name.localeCompare(b.name, "en"));
    const letters = [...new Set(items.map((r) => first(r.name)))];
    let letter = url.searchParams.get("letter");
    if (items.length <= 20 || !letters.includes(letter)) letter = "All";
    options(group, directory.querySelector(".chips"), Object.keys(fields), key);
    options(
      initial,
      directory.querySelector(".index"),
      ["All", ...letters],
      letter,
    );
    initial.parentElement.hidden = directory.querySelector(".index").hidden =
      items.length <= 20;
    list.replaceChildren();
    for (const { name, f } of items) {
      if (letter !== "All" && first(name) !== letter) continue;
      const a = document.createElement("a");
      if (key === "Titles") {
        a.href = f.url;
        const picture = document.createElement("picture");
        const source = document.createElement("source");
        source.media = "(max-width:820px)";
        source.srcset = f.poster;
        const img = new Image(36, 52);
        img.loading = "lazy";
        img.alt = "";
        picture.append(source, img);
        a.append(picture);
      } else if (key === "Genres") {
        a.href = pages.genre[name];
      } else {
        const value = key === "Decades" ? name.slice(0, -1) : name;
        a.href = "/?" + new URLSearchParams({ [params[key]]: value });
      }
      const title = document.createElement("strong");
      title.textContent = name;
      const detail = document.createElement("span");
      detail.textContent = key === "Titles" ? f.year : "↗";
      a.append(title, " ", detail);
      list.append(a);
    }
  }
  function change(event) {
    const url = new URL(location.href);
    url.hash = "";
    url.searchParams.set("by", group.value);
    url.searchParams.delete("letter");
    if (event.target === initial && initial.value !== "All")
      url.searchParams.set("letter", initial.value);
    history.replaceState(null, "", url);
    render();
    window.scrollTo(0, 0);
  }
  group.onchange = initial.onchange = change;
  window.addEventListener("hashchange", render);
  render();
})();

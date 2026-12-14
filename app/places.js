// Địa điểm tự thêm được lưu trong hồ sơ mã hóa của tài khoản đang mở.
const CustomPlaces = (() => {
  const menu = document.getElementById("menu");
  const section = document.createElement("section");
  section.className = "custom-places";
  section.hidden = true;
  section.setAttribute("aria-labelledby", "customPlacesTitle");
  section.innerHTML = `
    <header class="custom-places-header">
      <h2 id="customPlacesTitle">Địa điểm của tôi</h2>
      <button type="button" class="place-primary" data-place-action="add">＋ Thêm địa điểm</button>
    </header>
    <p class="note" id="customPlacesStatus" role="status" hidden></p>
    <div class="custom-places-list"></div>
    <dialog class="acct-dialog place-dialog" aria-labelledby="placeFormTitle">
      <button type="button" class="place-close" aria-label="Đóng" data-place-action="close">×</button>
      <h2 id="placeFormTitle"></h2>
      <form class="place-form" autocomplete="off">
        <label>Tên địa điểm <input name="title" required maxlength="80"></label>
        <label>Mô tả <textarea name="description" rows="3" maxlength="1000"></textarea></label>
        <label>Giá <input name="price" maxlength="80" placeholder="80.000đ/người hoặc miễn phí"></label>
        <label>Link video <input name="video" type="url" inputmode="url" maxlength="500" placeholder="https://…"></label>
        <p class="place-form-error" role="alert" hidden></p>
        <button type="submit" class="primary">Lưu địa điểm</button>
      </form>
    </dialog>`;
  menu.prepend(section);
  const list = section.querySelector(".custom-places-list");
  const status = section.querySelector("#customPlacesStatus");
  const dialog = section.querySelector("dialog");
  const form = dialog.querySelector("form");
  const error = form.querySelector(".place-form-error");
  const fields = form.elements;
  let draft = null;
  let saving = false;

  const privatePlaces = (user) => Array.isArray(user?.customPlaces) ? user.customPlaces : [];
  const text = (value) => esc(String(value ?? ""));

  function videoLink(value) {
    try {
      const url = new URL(value);
      return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password ? url.href : "";
    } catch { return ""; }
  }

  function card(place) {
    const video = videoLink(place.video);
    return `<article class="custom-place-card">
      <h3>${text(place.title)}</h3>
      ${place.description ? `<p>${text(place.description)}</p>` : ""}
      ${place.price ? `<b class="custom-place-price">${text(place.price)}</b>` : ""}
      <div class="custom-place-actions">
        ${video ? `<a href="${text(video)}" target="_blank" rel="noopener noreferrer">Xem video ↗</a>` : ""}
        <button type="button" data-place-action="edit" data-place-id="${text(place.id)}">Sửa</button>
        <button type="button" data-place-action="delete" data-place-id="${text(place.id)}">Xóa</button>
      </div>
    </article>`;
  }

  function render() {
    const user = U();
    section.hidden = !user;
    const places = privatePlaces(user);
    list.innerHTML = places.length ? places.map(card).join("") : '<p class="note custom-places-empty">Lưu những nơi bạn muốn ghé khi đi Đà Nẵng.</p>';
  }

  function show(element, message) {
    element.textContent = message;
    element.hidden = !message;
  }

  function open(place) {
    form.reset();
    show(status, "");
    show(error, "");
    draft = { account: db.session, id: place?.id || null };
    dialog.querySelector("h2").textContent = place ? "Sửa địa điểm" : "Thêm địa điểm riêng";
    for (const name of ["title", "description", "price", "video"]) fields.namedItem(name).value = place?.[name] || "";
    dialog.showModal();
    fields.namedItem("title").focus();
  }

  function readForm() {
    const data = new FormData(form);
    const place = {
      title: data.get("title").trim().slice(0, 80),
      description: data.get("description").trim().slice(0, 1000),
      price: data.get("price").trim().slice(0, 80),
      video: data.get("video").trim().slice(0, 500),
    };
    if (!place.title) throw Error("Nhập tên địa điểm để lưu.");
    if (place.video && !videoLink(place.video)) throw Error("Link video cần bắt đầu bằng https:// hoặc http://.");
    return place;
  }

  async function savePrivate(user, next) {
    const before = user.customPlaces;
    user.customPlaces = next;
    await saveDb();
    if (!failed) return;
    user.customPlaces = before;
    throw Error("Chưa lưu được địa điểm trên máy. Thử lại sau khi tải lại hồ sơ.");
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const user = U();
    if (saving || !user || draft?.account !== db.session) return;
    const submit = form.querySelector('[type="submit"]');
    saving = submit.disabled = true;
    show(error, "");
    try {
      const place = readForm();
      const places = privatePlaces(user);
      if (!draft.id && places.length >= 60) throw Error("Bạn đã lưu 60 địa điểm. Hãy xóa một mục để thêm địa điểm khác.");
      if (draft.id && !places.some((item) => item.id === draft.id)) throw Error("Địa điểm này đã được xóa.");
      const next = draft.id
        ? places.map((item) => item.id === draft.id ? { ...place, id: item.id } : item)
        : [{ ...place, id: crypto.randomUUID() }, ...places];
      await savePrivate(user, next);
      dialog.close();
      render();
      show(status, "Đã lưu địa điểm riêng.");
    } catch (err) {
      show(error, err.message);
    } finally {
      saving = submit.disabled = false;
    }
  });

  section.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-place-action]");
    const user = U();
    if (!button || !user || saving) return;
    const action = button.dataset.placeAction;
    if (action === "close") return dialog.close();
    if (action === "add") return open();
    const places = privatePlaces(user);
    const place = places.find((item) => item.id === button.dataset.placeId);
    if (!place) return;
    if (action === "edit") return open(place);
    if (!confirm("Xóa địa điểm này khỏi danh sách của bạn?")) return;
    saving = button.disabled = true;
    try {
      await savePrivate(user, places.filter((item) => item.id !== place.id));
      render();
      show(status, "Đã xóa địa điểm.");
    } catch (err) {
      show(status, err.message);
    } finally {
      saving = button.disabled = false;
    }
  });
  dialog.addEventListener("cancel", (event) => { if (saving) event.preventDefault(); });
  return { render };
})();

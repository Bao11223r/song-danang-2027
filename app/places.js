// Địa điểm riêng nằm trong hồ sơ mã hóa, địa điểm chia sẻ nằm trong dữ liệu nhóm.
const CustomPlaces = (() => {
  const menu = document.getElementById("menu");
  const section = document.createElement("section");
  section.className = "custom-places";
  section.hidden = true;
  section.setAttribute("aria-labelledby", "customPlacesTitle");
  section.innerHTML = `
    <header class="custom-places-header">
      <h2 id="customPlacesTitle">Địa điểm đã thêm</h2>
      <button type="button" class="place-primary" data-place-action="add">＋ Thêm địa điểm</button>
    </header>
    <p class="note" id="customPlacesStatus" role="status" hidden></p>
    <div class="custom-places-list"></div>
    <section class="custom-places-group" hidden aria-labelledby="customPlacesGroupTitle">
      <h3 id="customPlacesGroupTitle"></h3>
      <div class="custom-places-list"></div>
    </section>
    <dialog class="acct-dialog place-dialog" aria-labelledby="placeFormTitle">
      <button type="button" class="place-close" aria-label="Đóng" data-place-action="close">×</button>
      <h2 id="placeFormTitle"></h2>
      <form class="place-form" autocomplete="off">
        <label>Tên địa điểm <input name="title" required maxlength="80"></label>
        <label>Mô tả <textarea name="description" rows="3" maxlength="1000"></textarea></label>
        <label>Giá <input name="price" maxlength="80" placeholder="80.000đ/người hoặc miễn phí"></label>
        <label>Link video <input name="video" type="url" inputmode="url" maxlength="500" placeholder="https://…"></label>
        <label>Hiển thị cho
          <select name="scope">
            <option value="private">Chỉ mình tôi</option>
            <option value="group">Nhóm của tôi</option>
          </select>
        </label>
        <p class="place-scope-note note" hidden>Cần tham gia nhóm và kết nối mạng để chia sẻ.</p>
        <p class="place-form-error" role="alert" hidden></p>
        <button type="submit" class="primary">Lưu địa điểm</button>
      </form>
    </dialog>`;
  menu.querySelector(".discovery-scroll").insertBefore(section, document.getElementById("menuBody"));
  const list = section.querySelector(".custom-places-list");
  const status = section.querySelector("#customPlacesStatus");
  const groupSection = section.querySelector(".custom-places-group");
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

  function card(place, groupItem, group) {
    const video = videoLink(place.video);
    const canManage = !groupItem || groupItem.by === group.uid || group.owner;
    const id = groupItem?.id || place.id;
    const scope = groupItem ? "group" : "private";
    return `<article class="custom-place-card">
      <h3>${text(place.title)}</h3>
      ${place.description ? `<p>${text(place.description)}</p>` : ""}
      ${place.price ? `<b class="custom-place-price">${text(place.price)}</b>` : ""}
      ${groupItem?.byName ? `<small>Do ${text(groupItem.byName)} thêm</small>` : ""}
      <div class="custom-place-actions">
        ${video ? `<a href="${text(video)}" target="_blank" rel="noopener noreferrer">Xem video ↗</a>` : ""}
        ${canManage ? `<button type="button" data-place-action="edit" data-place-id="${text(id)}" data-place-scope="${scope}">Sửa</button>
        <button type="button" data-place-action="delete" data-place-id="${text(id)}" data-place-scope="${scope}">Xóa</button>` : ""}
      </div>
    </article>`;
  }

  function render() {
    const user = U();
    section.hidden = !user;
    const places = privatePlaces(user);
    list.innerHTML = places.length ? places.map((place) => card(place)).join("") : '<p class="note custom-places-empty">Lưu những nơi bạn muốn ghé khi đi Đà Nẵng.</p>';
    const group = user && Team.placeGroup();
    groupSection.hidden = !group;
    groupSection.querySelector("h3").textContent = group ? `Địa điểm nhóm · ${group.name || "Nhóm của tôi"}` : "";
    groupSection.querySelector(".custom-places-list").innerHTML = group && group.places.length
      ? group.places.sort((a, b) => b.up - a.up).map((item) => card(item.d || {}, item, group)).join("")
      : '<p class="note custom-places-empty">Chưa có địa điểm nào được chia sẻ cho nhóm.</p>';
  }

  function show(element, message) {
    element.textContent = message;
    element.hidden = !message;
  }

  function open(place, scope = "private") {
    form.reset();
    show(status, "");
    show(error, "");
    const group = Team.placeGroup();
    draft = { account: db.session, id: place?.id || null, scope, group: group?.code || null };
    const select = fields.namedItem("scope");
    const option = select.querySelector('[value="group"]');
    option.disabled = !group;
    option.textContent = group ? `Nhóm · ${group.name || "Nhóm của tôi"}` : "Nhóm của tôi";
    select.value = scope;
    select.disabled = !!place;
    form.querySelector(".place-scope-note").hidden = !!place || !!group;
    dialog.querySelector("h2").textContent = place ? "Sửa địa điểm" : "Thêm địa điểm";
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
      const shared = (draft.id ? draft.scope : fields.namedItem("scope").value) === "group";
      if (shared) {
        await Team.savePlace(draft.group, place, draft.id);
      } else {
        const places = privatePlaces(user);
        if (!draft.id && places.length >= 60) throw Error("Bạn đã lưu 60 địa điểm. Hãy xóa một mục để thêm địa điểm khác.");
        if (draft.id && !places.some((item) => item.id === draft.id)) throw Error("Địa điểm này đã được xóa.");
        const next = draft.id
          ? places.map((item) => item.id === draft.id ? { ...place, id: item.id } : item)
          : [{ ...place, id: crypto.randomUUID() }, ...places];
        await savePrivate(user, next);
      }
      dialog.close();
      render();
      show(status, shared ? "Đã lưu địa điểm cho nhóm." : "Đã lưu địa điểm riêng.");
    } catch (err) {
      show(error, err.code === "PERMISSION_DENIED"
        ? "Firebase chưa cho phép lưu địa điểm nhóm. Bạn có thể chọn Chỉ mình tôi rồi lưu."
        : err.message);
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
    const id = button.dataset.placeId;
    const shared = button.dataset.placeScope === "group";
    const group = shared ? Team.placeGroup() : null;
    if (shared && !group) return;
    const entry = group?.places.find((item) => item.id === id);
    if (group && (!entry || (entry.by !== group.uid && !group.owner))) return;
    const places = privatePlaces(user);
    const place = entry ? { ...entry.d, id } : places.find((item) => item.id === id);
    if (!place) return;
    if (action === "edit") return open(place, shared ? "group" : "private");
    if (!confirm(shared ? "Xóa địa điểm này khỏi danh sách nhóm?" : "Xóa địa điểm này khỏi danh sách của bạn?")) return;
    saving = button.disabled = true;
    try {
      if (shared) await Team.savePlace(group.code, null, id, true);
      else await savePrivate(user, places.filter((item) => item.id !== id));
      render();
      show(status, "Đã xóa địa điểm.");
    } catch (err) {
      show(status, err.message);
    } finally {
      saving = button.disabled = false;
    }
  });
  dialog.addEventListener("cancel", (event) => { if (saving) event.preventDefault(); });
  function loadGroup() {
    if (Team.mine() && Cloud.active()) Team.load();
  }
  function showGroup() {
    switchTab("menu");
    groupSection.scrollIntoView({ block:"nearest" });
  }
  document.addEventListener("song:group-places", () => {
    if (menu.classList.contains("active")) render();
  });
  return { render, loadGroup, showGroup };
})();

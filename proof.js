const results = document.querySelector("dl");
const rows = new Map();
function record(id, label, status) {
  if (!rows.has(id)) {
    const title = document.createElement("dt"),
      detail = document.createElement("dd");
    title.textContent = label;
    results.append(title, detail);
    rows.set(id, detail);
  }
  const row = rows.get(id);
  if (row.dataset.blocked) return;
  row.textContent = status;
  if (status.startsWith("Блокировка")) row.dataset.blocked = "yes";
}
const labels = {
  matching: "script-src · точный хеш",
  script: "script-src · лишний пробел",
  style: "style-src · встроенный стиль",
  img: "img-src · локальная картинка",
  connect: "connect-src · чтение JSON",
  media: "default-src · аудио без media-src",
};
for (const [id, label] of Object.entries(labels))
  record(id, label, "Проверка…");
document.addEventListener("securitypolicyviolation", (event) => {
  const id = event.effectiveDirective.split("-")[0];
  if (labels[id])
    record(
      id,
      null,
      "Блокировка CSP · " + event.effectiveDirective + " → " + event.blockedURI,
    );
});
const done = (id) => record(id, null, "Разрешено");
const fail = (id) => record(id, null, "Ошибка загрузки без подтверждения CSP");
window.mark = done;
const script = document.createElement("script");
script.textContent = "window.mark('matching')";
document.body.append(script);
window.mark = () => done("script");
const changed = document.createElement("script");
changed.textContent = script.textContent + " ";
document.body.append(changed);
const style = document.createElement("style");
style.textContent = "body { --proof: ok }";
document.head.append(style);
if (getComputedStyle(document.body).getPropertyValue("--proof").trim() === "ok")
  done("style");
const image = new Image();
image.onload = () => done("img");
image.onerror = () => fail("img");
image.src = "./sample.svg";
fetch("./profiles.json")
  .then((r) => (r.ok ? done("connect") : fail("connect")))
  .catch(() => fail("connect"));
const sound = new Audio();
sound.onloadedmetadata = () => done("media");
sound.onerror = () => fail("media");
sound.src =
  "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==";
setTimeout(() => {
  for (const row of rows.values())
    if (row.textContent === "Проверка…")
      row.textContent = "Результат не подтверждён";
}, 3000);

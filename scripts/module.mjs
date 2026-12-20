import { MODULE_ID, registerPresets } from "./presets.mjs";

Hooks.once("init", () => {
  if (game.system.id !== "investigator") return;
  registerPresets(CONFIG.Investigator);
});

// В PersonalDetailField системы 10.133 кнопка задана строкой "Create".
// У заполненных полей есть data-item-id, даже если название тоже "Create".
const createDetail = '[data-inv-theme] > div > .inv-default-input-grid > label[for] + div > a[data-inv-clickable][draggable="true"]:not([data-item-id])';
const sheetObservers = new WeakMap();

function translateCreate(button) {
  const text = button.firstChild;
  if (text?.nodeType === 3 && text.data === "Create") text.data = "Создать";
}

Hooks.on("renderPCSheetClass", (sheet, element) => {
  if (game.system.id !== "investigator" || game.i18n.lang !== "ru") return;
  sheetObservers.get(sheet)?.disconnect();
  element.querySelectorAll(createDetail).forEach(translateCreate);

  // React может отрисовать поля после хука или вернуть кнопку при удалении записи.
  const observer = new MutationObserver(records => {
    for (const { addedNodes } of records) {
      for (const node of addedNodes) {
        if (node.nodeType !== 1) continue;
        if (node.matches(createDetail)) translateCreate(node);
        else node.querySelectorAll(createDetail).forEach(translateCreate);
      }
    }
  });
  observer.observe(element, { childList: true, subtree: true });
  sheetObservers.set(sheet, observer);
});

Hooks.on("closePCSheetClass", sheet => {
  sheetObservers.get(sheet)?.disconnect();
  sheetObservers.delete(sheet);
});

Hooks.once("ready", () => {
  if (game.system.id !== "investigator" || game.i18n.lang !== "ru" || !game.user.isGM) return;
  if (game.user.getFlag(MODULE_ID, "guideRead")) return;

  // Закрытие крестиком оставляет напоминание на следующий вход.
  const { DialogV2 } = foundry.applications.api;
  new DialogV2({
    window: { title: "СЫЩИК — выбор русских правил" },
    content: `<p>Перевод интерфейса уже включён. Для русских способностей выберите набор правил до создания персонажей.</p>
      <ol>
        <li>Откройте настройки игры и нажмите <strong>Настройки системы «СЫЩИК»</strong>.</li>
        <li>В разделе <strong>Основное → Пресет системы</strong> выберите
        <strong>СЫЩИК — Базовые правила</strong> или <strong>Ночные хищники</strong>.</li>
        <li>Нажмите <strong>Сохранить изменения</strong> и создайте персонажа.</li>
      </ol>
      <p>В уже начатой игре сначала сделайте резервную копию. Смена пресета заменит настройки мира. Способности на существующих листах останутся прежними.</p>`,
    buttons: [
      {
        action: "dismiss", label: "Больше не показывать",
        callback: () => game.user.setFlag(MODULE_ID, "guideRead", true)
      },
      { action: "later", label: "Напомнить позже", default: true }
    ]
  }).render({ force: true });
});

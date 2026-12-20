import { MODULE_ID, registerPresets } from "./presets.mjs";

Hooks.once("init", () => {
  if (game.system.id !== "investigator") return;
  registerPresets(CONFIG.Investigator);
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

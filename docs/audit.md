# Аудит локализации GUMSHOE для Foundry VTT 14

**Границы аудита.** Ниже сравниваются исходная система и Phenomen до установки нашего модуля. [Текущий план](plan.md) предусматривает самостоятельный перевод и две русские конфигурации с собственными библиотеками. Phenomen и Babele используются в этом аудите как источники для сравнения и проверки совместимости. Система ищет часть способностей по точному названию. Перевод одной библиотеки без синхронизации с пресетом может лишить агента возможности тратить пункты Связей, проверять Самообладание или выбирать инициативу.

[Сверка терминов](terminology-review.md) · [План разработки и приёмки](plan.md) · [Повторная проверка](#повторная-проверка)

## Что проверено

| Компонент | Версия или источник | Результат |
|---|---|---|
| [GUMSHOE](https://github.com/lumphammer/gumshoe-fvtt/releases/tag/v10.133) | `investigator` 10.133, [исходники d84ef5d](https://github.com/lumphammer/gumshoe-fvtt/tree/d84ef5dd6a2ccad6c8e78426ba9574c158de946d) | В манифесте минимум и проверенная версия Foundry — 14. Русского словаря в системе нет |
| [Phenomen](https://github.com/phenomen/foundry-vtt-ru/releases/tag/release-v14) | `ru-ru` 14.371.1, [исходники 526fbaa](https://github.com/phenomen/foundry-vtt-ru/tree/526fbaaa9c58d26749e98c27045fee3e12dd0793) | Источник русского интерфейса и части библиотек. Файлы перевода investigator совпали с архивом |
| [Babele](https://gitlab.com/riccisi/foundryvtt-babele/-/blob/2.9.1/module/module.json) | `babele` 2.9.1 | Манифест указывает Foundry от 13, проверена 14. Требует `lib-wrapper` |
| [libWrapper](https://github.com/ruipin/fvtt-lib-wrapper/releases/tag/v1.13.5.1) | `lib-wrapper` 1.13.5.1 | В манифесте подтверждена поддержка Foundry 14 |

Проверены опубликованные архивы системы и Phenomen, исходники системы, модуля перевода и Babele. Для системы взят последний стабильный релиз на момент аудита. Ветка `main` уже содержит изменения английского словаря и пресетов. Фактические версии на компьютере ведущего и работу в запущенном мире предстоит проверить. Ни установленные файлы, ни мир не менялись.

## Интерфейс

Основной словарь [public/lang/en.json](https://github.com/lumphammer/gumshoe-fvtt/blob/v10.133/public/lang/en.json) сопоставлен с [i18n/systems/investigator.json](https://github.com/phenomen/foundry-vtt-ru/blob/526fbaaa9c58d26749e98c27045fee3e12dd0793/public/i18n/systems/investigator.json) по полным ключам. В колонке Phenomen учитывается любое непустое значение. Это показатель наличия строк, качество перевода оценивается отдельно.

| Группа | В системе | У Phenomen | Отсутствуют |
|---|---:|---:|---:|
| `investigator.*` | 652 | 235 | 417 |
| `TYPES.Actor.*` и `TYPES.Item.*` | 12 | 10 | 2 |
| **Основной файл** | **664** | **245 (36,9 %)** | **419** |

- В основном файле есть общие механики и настройки нескольких игр. 419 — объём отсутствующих ключей всего файла. Точное число строк, видимых только в базовой игре и «Ночных хищниках», требует проверки экранов при разных настройках.
- Из 124 строк с параметрами 105 отсутствуют в переводе. У 19 совпадающих строк наборы подстановок, включая регистр и число повторений, сохранены.
- В файле Phenomen 269 ключей. 24 не встретились ни в одном из двух английских словарей. Например, `investigator.ShowHitThresholdCounter`. Перед переносом проверить их вызовы, автоматически ничего не удалять.
- Дополнительный файл `moribundWorld/en.json` содержит 50 ключей, из них `Short` и `Difficulty` также есть в основном. Оставшиеся 48 относятся к Dying Earth и в первый объём не входят.
- Примеры пропусков — `TYPES.Item.networkContact`, `AbilityRowHint`, `CombatAbilitiesNote`, `WaitingForTheGMsDifficulty`, `WoundStateHurt` и `NetworkSummary`. Для краткости у последних пяти опущен префикс `investigator.`.

## Где формируется текст

| Область | Проверенные пути в теге 10.133 | Последствия для модуля |
|---|---|---|
| Листы персонажей, группы и предметов | [Translate](https://github.com/lumphammer/gumshoe-fvtt/blob/v10.133/src/components/Translate.tsx), [getTranslated](https://github.com/lumphammer/gumshoe-fvtt/blob/v10.133/src/functions/getTranslated.ts), [PCSheetPanels](https://github.com/lumphammer/gumshoe-fvtt/blob/v10.133/src/components/characters/PCSheetPanels.tsx) | React вызывает `game.i18n.format` по ключу `investigator.` + `Case.pascal(text)`. Пользовательские поля и часть подписей из настроек выводятся напрямую через `noTranslate` |
| Настройки и импорт | [CoreSettings](https://github.com/lumphammer/gumshoe-fvtt/blob/v10.133/src/components/settings/CoreSettings.tsx), [ImportExportSettings](https://github.com/lumphammer/gumshoe-fvtt/blob/v10.133/src/components/settings/Misc/ImportExportSettings.tsx) | Список использует `displayName`. Есть прямые английские уведомления, например `Settings exported to file` |
| Чат, броски, атаки и подсказки | [Карточки сообщений](https://github.com/lumphammer/gumshoe-fvtt/tree/v10.133/src/components/messageCards), [AbilitySlugEdit](https://github.com/lumphammer/gumshoe-fvtt/blob/v10.133/src/components/characters/AbilitySlugEdit.tsx#L66) | Встречаются форматируемые фразы, HTML и запасные короткие подписи. Вне словаря остаются `aria-label="Difficulty"` в `TestResolution` и `title="Occupational Ability?"` на листе |
| Способности и категории | [Редактор списка](https://github.com/lumphammer/gumshoe-fvtt/blob/v10.133/src/components/characters/AbilitiesAreaEdit.tsx#L159-L166), [значки](https://github.com/lumphammer/gumshoe-fvtt/blob/v10.133/src/components/abilities/AbilityBadges.tsx#L158-L169) | Выводятся фактические категории и `unlocks[].description`. Покрытие JSON этого не отражает |

Перечень прямых английских строк выборочный. Для недоступных через i18n мест нужны отдельная проверка в интерфейсе и ограниченные по области решения. Подмена текста всей страницы опасна для имён персонажей, заметок, кнопок и повторной отрисовки React.

## Библиотеки

В [манифесте](https://github.com/lumphammer/gumshoe-fvtt/blob/v10.133/public/system.json) 21 библиотека. Для первого этапа в объём базы включены SRD и общие противники. У «Ночных хищников» две собственные библиотеки. В пяти наборах имена и идентификаторы YAML сверены с [babele-sources](https://github.com/lumphammer/gumshoe-fvtt/tree/v10.133/babele-sources) и записями Phenomen. В ключах системы действительно написано `niceBlackAgents`.

| Коллекция после `investigator.` | Документы | Имена у Phenomen | Работа |
|---|---:|---:|---|
| `srdAbilities` | 127 | 127 | Два английских имени, 11 расхождений со словарём, совпадающие русские имена |
| `srdWeapons` | 9 | 9 | Проверить названия и связь оружия с боевой способностью |
| `opponentAbilities` | 6 | 6 | Четыре способности и два оружия. Проверить ближнюю и дальнюю атаки |
| `niceBlackAgentsAbilities` | 62 | 50 | 39 исследовательских и 23 общие способности. Дополнить 12 имён, исправить 16 |
| `niceBlackAgentsNPCAbilities` | 7 | 7 | Исправить три имени |
| **Всего** | **211** | **199** | **12 пропущенных имён, отдельно правки и вложенные подписи** |

У агентов 14 научных, 12 межличностных и 13 прикладных способностей. В исходных документах пяти наборов поля заметок пусты. Заполнять их текстами из книг не требуется. Нужен также перевод заголовков двух библиотек «Ночных хищников», у Phenomen название игры осталось английским.

**Скрытый объём.** [Генератор переводов](https://github.com/lumphammer/gumshoe-fvtt/blob/v10.133/src/packTranslations.ts) не включает 21 подпись `system.unlocks[].description` (19 уникальных). Например, у [Hand-to-Hand](https://github.com/lumphammer/gumshoe-fvtt/blob/v10.133/src/packs/niceBlackAgentsAbilities/generalAbility_Hand_to_Hand_xYV0t9jj1gL4Xalh.yml) строка `Eye of the Tiger` используется и как подпись, и как `id`. Перевести можно только подпись.

**Категории.** Система [регистрирует](https://github.com/lumphammer/gumshoe-fvtt/blob/v10.133/src/startup/registerBabele.ts) каталог `lang/babele` на событии `babele.init`. Системное сопоставление `Item.category` ведёт к `system.categoryId`. [Конвертер Phenomen](https://github.com/phenomen/foundry-vtt-ru/blob/526fbaaa9c58d26749e98c27045fee3e12dd0793/src/systems/investigator.js) указывает старое поле `system.category`. [Миграция](https://github.com/lumphammer/gumshoe-fvtt/blob/v10.133/src/module/items/migrateCategoryToCategoryId.ts) удаляет его. Нельзя рассчитывать, что конвертер переведёт текущие категории. Сохранить исходные ID и отдельно проверить отображение заголовков. Подмена `categoryId` в одном месте создаст расхождение с настройками мира.

## Почему требуется отдельная проверка пресета

1. В [presets.ts](https://github.com/lumphammer/gumshoe-fvtt/blob/v10.133/src/presets.ts#L191-L222) встроенный `niceBlackAgentsPreset` задаёт `niceTheme`, две библиотеки, подписи, четыре боевые способности и настройки травм. Названия `Stability` и `Network` приходят из [значений по умолчанию](https://github.com/lumphammer/gumshoe-fvtt/blob/v10.133/src/settings/resolvePresetSettings.ts). В новом мире [изначально применяется](https://github.com/lumphammer/gumshoe-fvtt/blob/v10.133/src/startup/migrateWorldIfNeeded.ts#L53-L63) `pathOfCthulhuPreset`. Отдельного встроенного пресета SRD нет. Это важно для первого запуска и не расширяет заказ до полного перевода Trail of Cthulhu.
2. При [создании персонажа](https://github.com/lumphammer/gumshoe-fvtt/blob/v10.133/src/startup/installNewCharacterPacksHookHandler.ts) система копирует `name`, `img`, `system` и `type`. Флаги Babele с исходным именем в этом пути не копируются. Обновление перевода не переименует старые документы.
3. [Поиск общей способности](https://github.com/lumphammer/gumshoe-fvtt/blob/v10.133/src/module/items/findGeneralAbility.ts) сравнивает тип и имя. Так находятся [Самообладание и Связи](https://github.com/lumphammer/gumshoe-fvtt/blob/v10.133/src/module/actors/pcDerived.ts). Здоровье сначала ищется по привязке к ресурсу `health`. [Лист группы](https://github.com/lumphammer/gumshoe-fvtt/blob/v10.133/src/components/party/functions.ts#L119-L124) также использует пару «тип + имя».
4. [Инициатива](https://github.com/lumphammer/gumshoe-fvtt/blob/v10.133/src/components/abilities/AbilityMainBits.tsx#L57-L70) зависит от `combatAbilities`. При [создании оружия](https://github.com/lumphammer/gumshoe-fvtt/blob/v10.133/src/startup/installItemCombatAbilityHandler.ts) неизвестное имя может замениться первой боевой способностью. Уже в оригинале огнестрельное оружие SRD ссылается на `Firearms`, а у агента есть `Shooting`. При тесте нужно отделить это различие наборов от ошибок перевода.

## Повторная проверка

[Скрипт аудита](../tools/audit.py) читает локальные копии, печатает JSON с полными списками пропусков, несовпадений параметров, повторяющихся имён и вложенных подписей. Для запуска использованы Python 3.12 и PyYAML 6.0.3. Опциональная [проверка Babele](../tools/probe-babele.mjs) использует Node.js 24 и тестовые объекты из [исходников Babele 2.9.1](https://gitlab.com/riccisi/foundryvtt-babele/-/tree/2.9.1). Эти инструменты нужны только для разработки.

Из корня проекта при наличии соседних копий исходников и архивов команду можно выполнить так

```sh
python3 tools/audit.py ../gumshoe-fvtt ../investigator.zip ../ru-ru.zip \
  --babele ../foundryvtt-babele-2.9.1 > ../audit.json
```

Без `--babele` проверяются только данные. Для повтора с теми же входами нужны тег `v10.133` и архивы со следующими SHA-256. Ссылка Phenomen `release-v14` переиспользуется для обновлений.

| Архив | SHA-256 |
|---|---|
| [investigator.zip](https://github.com/lumphammer/gumshoe-fvtt/releases/download/v10.133/investigator.zip) | `a0920eff3f1defd708489cd0e924c31066b399a3dff2d40384dde59cbbab2c44` |
| [ru-ru.zip](https://github.com/phenomen/foundry-vtt-ru/releases/download/release-v14/ru-ru.zip) | `2fadc24c604cf7efa8d3e295d2368a7a2d069a1669e442ca189bc13e52f05e7b` |

**Результат проверки Babele.** Для 211 документов проверены оба порядка объединения записей Phenomen по имени с тестовыми записями по `_id`. Класс `MappedCompendium` выбрал `_id`. Конвертер `structured` с ключом `id` изменил только описания 21 вложенной записи. Типы, ID, остальные поля `system` и исходные объекты сохранились. Тест использует маркеры вместо переводов, имитирует API Foundry и не проверяет загрузку каталогов, приоритет названий библиотек, работу React или создание персонажей в мире.

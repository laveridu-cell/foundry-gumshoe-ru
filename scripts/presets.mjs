export const MODULE_ID = "foundry-gumshoe-ru";

// Названия категорий служат ключами группировки в собственных пакетах модуля.
export const groups = {
  Academic: "Научные",
  Interpersonal: "Межличностные",
  Technical: "Прикладные",
  General: "Общие"
};

export function makePreset(kind) {
  if (kind !== "basic" && kind !== "nba") throw new Error("Неизвестный пресет " + kind);
  const nba = kind === "nba";
  return {
    schemaVersion: "v1",
    displayName: nba ? "Ночные хищники" : "СЫЩИК — Базовые правила",
    defaultThemeName: nba ? "niceTheme" : "tealTheme",
    investigativeAbilityCategories: [groups.Academic, groups.Interpersonal, groups.Technical],
    generalAbilityCategories: [groups.General],
    combatAbilities: nba
      ? ["Рукопашный бой", "Холодное оружие", "Стрельба", "Атлетика"]
      : ["Драка", "Стрельба", "Атлетика"],
    genericOccupation: nba ? "Агент" : "Сыщик",
    occupationLabel: nba ? "Предыстория" : "Род занятий",
    personalDetails: [
      { name: "Мотив", type: "item" },
      ...(nba ? [{ name: "Прежний покровитель", type: "item" }] : [])
    ],
    longNotes: nba ? ["Легенды", "Контакты", "Доверие"] : ["Заметки", "Контакты"],
    newPCPacks: [`${MODULE_ID}.${kind}`],
    newNPCPacks: [`${MODULE_ID}.${kind}-npc`],
    pcStats: { hitThreshold: { name: "Защита", default: 3, placement: "combat" } },
    npcStats: {
      hitThreshold: { name: "Защита", default: 3 },
      armor: { name: "Броня", default: 0 },
      alertness: { name: "Бдительность", default: 0 },
      stealth: { name: "Скрытность", default: 0 },
      stabilityLoss: { name: "Потеря самообладания", default: 0 }
    },
    equipmentCategories: { general: { name: "Общее", fields: {} } },
    useWoundStatusEffects: nba,
    useCriticalHits: nba,
    useStabilityRules: nba,
    stabilityAbility: "Самообладание",
    useStabilityStates: nba,
    stabilityStates: {
      shaken: { name: "Шок", upTo: 0 },
      shattered: { name: "Надлом", upTo: -6 },
      gone: { name: nba ? "Неизлечимое безумие" : "Безумие", upTo: -12 }
    },
    useTrauma: nba,
    traumaTypes: nba ? [{
      id: "trauma", name: "Травма", difficulty: 4, adaptedDifficulty: 4,
      causesSanityLoss: false, useAdaptation: false, cappedAbilities: [],
      capsBonds: false, refreshPenalty: 0
    }] : [],
    useNetworkContacts: nba,
    networkAbility: "Связи",
    walkingFireSpendAbilities: ["Атлетика"],
    fullAutoSpendAbilities: ["Атлетика", "Самообладание"],
    bondRebuildSpendCategory: groups.Interpersonal
  };
}

export function registerPresets(api) {
  for (const kind of ["basic", "nba"]) {
    api.installPreset(`${MODULE_ID}-${kind}`, makePreset(kind));
  }
}

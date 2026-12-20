import { readFileSync } from "node:fs";
import { groups } from "../scripts/presets.mjs";

const abilities = JSON.parse(readFileSync(new URL("../data/abilities.json", import.meta.url), "utf8"));

function item(_id, name, type, icon, system) {
  return {
    _id, _key: `!items!${_id}`, name, type,
    img: `systems/investigator/assets/icons/${icon}.webp`,
    system, effects: [], flags: {}, folder: null, sort: 0
  };
}

function ability({ _id, name, group, rating = 0, resourceId = "", ...overrides }) {
  const general = group === "General";
  const type = general ? "generalAbility" : "investigativeAbility";
  if (!Object.hasOwn(groups, group)) throw new Error("Неизвестная категория " + group);
  return item(_id, name, type, general ? "fist" : "magnifying-glass", {
    categoryId: groups[group], rating, pool: rating, notes: "",
    min: resourceId ? -12 : 0, max: general ? 99 : 8,
    hasSpecialities: false, specialitiesMode: "one", specialities: [],
    occupational: false, showTracker: Boolean(resourceId), boost: false,
    excludeFromGeneralRefresh: false, refreshesDaily: false,
    unlocks: [], situationalModifiers: [], allowPoolToExceedRating: false,
    hideIfZeroRated: !general,
    ...(general ? {
      canBeInvestigative: false, goesFirstInCombat: false, combatBonus: 0,
      damageBonus: 0, isPushPool: false, linkToResource: Boolean(resourceId),
      resourceId, mwTrumps: "", mwTrumpedBy: "", mwRefreshGroup: 2
    } : { isQuickShock: false }),
    ...overrides
  });
}

function opponentAttack(ranged) {
  return item(ranged ? "22OX0oxOGaNGNTBj" : "Y7IkBEmviVgAjBhg",
    ranged ? "Дистанционная атака" : "Атака в ближнем бою", "weapon", "trench-knife", {
      ability: ranged ? "Стрельба" : "Драка", notes: "", damage: 1,
      pointBlankDamage: ranged ? 2 : 0, closeRangeDamage: 0, nearRangeDamage: 0, longRangeDamage: 0,
      isPointBlank: true, isCloseRange: ranged, isNearRange: ranged, isLongRange: false,
      usesAmmo: ranged, ammoPerShot: 1, cost: 0, ammo: { min: 0, max: 10, value: 10 }
    });
}

export function makePacks() {
  const packs = Object.fromEntries(
    Object.entries(abilities).map(([name, rows]) => [name, rows.map(ability)])
  );
  packs["basic-npc"].push(opponentAttack(false), opponentAttack(true));
  return packs;
}

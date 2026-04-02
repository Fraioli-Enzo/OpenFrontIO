# Ajouter une nouvelle structure de défense

Ce guide décrit la procédure complète pour ajouter une structure de défense (bâtiment statique capturable, bonus défensif à portée) en se basant sur l'exemple du `DefensePost`.

---

## Vue d'ensemble

Une structure de défense repose sur quatre couches :
1. **Core** — déclaration du type, logique d'exécution, bonus d'attaque
2. **Configuration** — coût, durée de construction, portée, bonus
3. **Client** — icône menu, sprite sur la carte, raccourci clavier
4. **Assets** — fichiers SVG/PNG

---

## 1. Déclarer le type d'unité

**Fichier :** `src/core/game/Game.ts`

Ajouter une entrée dans l'enum `UnitType` :
```ts
MaStructure = "Ma Structure",
```

Ajouter dans le groupe `Structures` (la cascade vers `BuildMenus` et `PlayerBuildable` est automatique) :
```ts
export const Structures = unitTypeGroup([
  // ...existants...
  UnitType.MaStructure,
] as const);
```

> **Attention :** Ne pas ajouter dans `Nukes` ni `BuildableAttacks` — cela est réservé aux armes.

Ajouter l'entrée dans l'interface `UnitDataMap` (plus bas dans le même fichier) :
```ts
[UnitType.MaStructure]: Record<string, never>;
```

---

## 2. Déclarer dans StatsSchemas

**Fichier :** `src/core/StatsSchemas.ts`

Ajouter `UnitType.MaStructure` à l'union `BuildableUnitType` et lui attribuer une abréviation :
```ts
export type BuildableUnitType =
  | UnitType.DefensePost
  // ...
  | UnitType.MaStructure;

// Dans la map d'abréviations :
[UnitType.MaStructure]: "mast",
```

---

## 3. Configurer le coût et les paramètres

**Fichier :** `src/core/configuration/DefaultConfig.ts`

Ajouter les méthodes de configuration (portée, bonus) :
```ts
maStructureRange(): number {
  return 25; // rayon en tuiles
}

maStructureDefenseBonus(): number {
  return 3; // multiplicateur de défense
}
```

Ajouter le coût dans `unitInfo()` :
```ts
case UnitType.MaStructure:
  info = {
    cost: this.costWrapper(
      (numUnits: number) => Math.min(300_000, (numUnits + 1) * 75_000),
      UnitType.MaStructure,
    ),
    constructionDuration: this.instantBuild() ? 0 : 5 * 10, // 5 secondes
  };
  break;
```

Ajouter la logique de bonus dans `attackLogic()` (pour que la structure protège les tuiles voisines) :
```ts
for (const s of gm.nearbyUnits(
  tileToConquer,
  gm.config().maStructureRange(),
  UnitType.MaStructure,
)) {
  if (s.unit.owner() === defender) {
    mag *= this.maStructureDefenseBonus();
    break;
  }
}
```

---

## 4. Créer l'exécution de la structure

**Fichier à créer :** `src/core/execution/MaStructureExecution.ts`

```ts
import { Execution, Game, Unit } from "../game/Game";

export class MaStructureExecution implements Execution {
  private mg: Game;
  private active: boolean = true;

  constructor(private structure: Unit) {}

  init(mg: Game, _ticks: number): void {
    this.mg = mg;
  }

  tick(_ticks: number): void {
    if (!this.structure.isActive()) {
      this.active = false;
      return;
    }
    if (this.structure.isUnderConstruction()) {
      return;
    }
    // Logique active de la structure (optionnelle)
  }

  isActive(): boolean {
    return this.active;
  }

  activeDuringSpawnPhase(): boolean {
    return false;
  }
}
```

---

## 5. Brancher la construction

**Fichier :** `src/core/execution/ConstructionExecution.ts`

Importer la nouvelle exécution et ajouter le case dans `completeConstruction()` :
```ts
import { MaStructureExecution } from "./MaStructureExecution";

// Dans completeConstruction() :
case UnitType.MaStructure:
  this.mg.addExecution(new MaStructureExecution(unit));
  break;
```

---

## 6. Gérer la capture (optionnel)

**Fichier :** `src/core/execution/PlayerExecution.ts`

Si la structure doit se comporter comme `DefensePost` à la capture :
```ts
if (u.type() === UnitType.MaStructure) {
  u.decreaseLevel(captor);
  if (u.isActive()) {
    captor.captureUnit(u);
  }
}
```

---

## 7. Configurer le raccourci clavier

**Fichier :** `src/client/InputHandler.ts`

```ts
// Dans defaultKeybinds :
buildMaStructure: "Digit6",

// Dans buildKeyBindings[] :
{ key: "buildMaStructure", type: UnitType.MaStructure },
```

**Fichier :** `src/client/UserSettingModal.ts`

```ts
const DefaultKeybinds: Record<string, string> = {
  // ...
  buildMaStructure: "Digit6",
};
```

---

## 8. Afficher dans la barre de construction

**Fichier :** `src/client/graphics/layers/UnitDisplay.ts`

```ts
// Import de l'icône :
const maStructureIcon = assetUrl("images/MaStructureIcon.svg");

// Propriété de suivi :
private _maStructure = 0;

// Dans le tick de mise à jour :
this._maStructure = player.totalUnitLevels(UnitType.MaStructure);

// Dans le rendu HTML :
${this.renderUnitItem(
  maStructureIcon,
  this._maStructure,
  UnitType.MaStructure,
  "ma_structure",
  this.keybinds["buildMaStructure"]?.key ?? "6",
)}
```

---

## 9. Ajouter au menu de construction (Ctrl+clic)

**Fichier :** `src/client/graphics/layers/BuildMenu.ts`

```ts
// Import de l'icône :
const maStructureIcon = assetUrl("images/MaStructureIcon.svg");

// Dans buildTable[] :
{
  unitType: UnitType.MaStructure,
  icon: maStructureIcon,
  description: "build_menu.desc.ma_structure",
  key: "unit_type.ma_structure",
  countable: true,
},
```

---

## 10. Configurer le rendu sur la carte

**Fichier :** `src/client/graphics/layers/StructureLayer.ts`

```ts
// Import du sprite carte :
const maStructureSprite = assetUrl("images/buildings/mastructure.png");

// Dans unitConfigs :
[UnitType.MaStructure]: {
  icon: maStructureSprite,
  borderRadius: BASE_BORDER_RADIUS * RADIUS_SCALE_FACTOR,
  territoryRadius: BASE_TERRITORY_RADIUS * RADIUS_SCALE_FACTOR,
},
```

---

## 11. Ajouter les assets

**Dossier :** `resources/images/`
- `MaStructureIcon.svg` — icône blanche sur fond transparent, pour la barre et le menu de construction

**Dossier :** `resources/images/buildings/`
- `mastructure.png` — sprite affiché sur la carte (format recommandé : 32x32 à 64x64 px)

---

## 12. Ajouter les traductions

**Fichier :** `resources/lang/en.json`

```json
"build_ma_structure": "My Structure",
"build_ma_structure_desc": "Build a My Structure under your cursor.",
"ma_structure": "My Structure",
"unit_type": {
  "ma_structure": "My Structure"
},
"build_menu": {
  "desc": {
    "ma_structure": "Increases defense bonus for nearby borders."
  }
}
```

**Fichier :** `resources/lang/fr.json`

```json
"build_ma_structure": "Ma Structure",
"build_ma_structure_desc": "Construire une Ma Structure sous votre curseur.",
"ma_structure": "Ma Structure",
"unit_type": {
  "ma_structure": "Ma Structure"
},
"build_menu": {
  "desc": {
    "ma_structure": "Augmente le bonus de défense des frontières voisines."
  }
}
```

---

## Récapitulatif des fichiers modifiés

| Fichier | Rôle |
|---------|------|
| `src/core/game/Game.ts` | Déclaration du type, groupe Structures, UnitDataMap |
| `src/core/StatsSchemas.ts` | BuildableUnitType + abréviation |
| `src/core/configuration/DefaultConfig.ts` | Coût, durée, portée, bonus défensif, attackLogic |
| `src/core/execution/MaStructureExecution.ts` | **Nouveau fichier** — logique par tick |
| `src/core/execution/ConstructionExecution.ts` | Import + case dans completeConstruction |
| `src/core/execution/PlayerExecution.ts` | Logique de capture (optionnel) |
| `src/client/InputHandler.ts` | Raccourci clavier |
| `src/client/UserSettingModal.ts` | Raccourci clavier configurable |
| `src/client/graphics/layers/UnitDisplay.ts` | Barre de construction (icône + compteur) |
| `src/client/graphics/layers/BuildMenu.ts` | Menu de construction Ctrl+clic |
| `src/client/graphics/layers/StructureLayer.ts` | Sprite sur la carte |
| `resources/lang/en.json` + `fr.json` | Traductions |
| `resources/images/` | Icône SVG |
| `resources/images/buildings/` | Sprite PNG carte |

---

## Différences clés avec une arme missile

| Aspect | Arme missile | Structure de défense |
|--------|-------------|---------------------|
| Groupe | `BuildableAttacks` + `Nukes` | `Structures` |
| Spawn | `nukeSpawn` + `NukeExecution` | `ConstructionExecution` standard |
| Mouvement | Mobile (vole vers la cible) | Statique |
| Capture | Non capturable | Capturable par l'ennemi |
| Rendu | `UnitLayer` + `FxLayer` + trajectoire | `StructureLayer` uniquement |
| Effet | Détonation à l'impact | Bonus passif via `attackLogic` |

# Ajouter une nouvelle arme de type missile

Ce guide décrit la procédure complète pour ajouter une arme de type missile (projectile en vol, détonation à l'impact) en se basant sur l'exemple de l'arme Bruno.

---

## Vue d'ensemble

Une arme de type missile repose sur trois couches :
1. **Core** — déclaration du type, logique de spawn et de détonation
2. **Configuration** — coût et magnitude (rayon d'explosion)
3. **Client** — sprite en vol, raccourci clavier, aperçu de trajectoire, effets visuels

---

## 1. Déclarer le type d'unité

**Fichier :** `src/core/game/Game.ts`

Ajouter une entrée dans l'enum `UnitType` :
```ts
MonArme = "MonArme",
```

Ajouter le type dans les groupes appropriés. Une arme missile ne doit pas être dans `Structures` (sinon elle sera considérée comme un bâtiment capturable).

```ts
export const Nukes = unitTypeGroup([
  // ...existants...
  UnitType.MonArme,
] as const);

export const BuildableAttacks = unitTypeGroup([
  // ...existants...
  UnitType.MonArme,
] as const);
```

`BuildableAttacks` est inclus dans `BuildMenus`, qui est inclus dans `PlayerBuildable`. Ajouter dans `BuildableAttacks` suffit pour que l'arme apparaisse dans le menu de construction.

Ajouter l'entrée dans l'interface `UnitDataMap` (plus bas dans le même fichier) :
```ts
[UnitType.MonArme]: Record<string, never>;
```

---

## 2. Déclarer le type comme NukeType

**Fichier :** `src/core/StatsSchemas.ts`

Ajouter `UnitType.MonArme` à l'union `NukeType` et à l'objet `unitTypeToBombUnit` :
```ts
export const bombUnits = ["abomb", "hbomb", "mirv", "mirvw", "bruno", "monarme"] as const;

export type NukeType =
  | UnitType.AtomBomb
  // ...
  | UnitType.MonArme;

export const unitTypeToBombUnit = {
  // ...
  [UnitType.MonArme]: "monarme",
} as const satisfies Record<NukeType, BombUnit>;
```

---

## 3. Configurer le coût et le rayon d'explosion

**Fichier :** `src/core/configuration/DefaultConfig.ts`

Ajouter le coût dans `unitInfo()` :
```ts
case UnitType.MonArme:
  info = {
    cost: this.costWrapper(() => 200_000, UnitType.MonArme),
  };
  break;
```

Ajouter le rayon dans `nukeMagnitudes()` :
```ts
case UnitType.MonArme:
  return { inner: 12, outer: 30 };
```

`inner` = rayon de destruction garantie, `outer` = rayon de destruction aléatoire (50% de chance).

---

## 4. Brancher la logique de lancement

**Fichier :** `src/core/game/PlayerImpl.ts`

Dans `canSpawnUnitType()`, l'arme doit utiliser `nukeSpawn` (pas `landBasedStructureSpawn`) :
```ts
case UnitType.AtomBomb:
case UnitType.HydrogenBomb:
case UnitType.MonArme:
  return this.nukeSpawn(targetTile, unitType);
```

**Fichier :** `src/core/execution/ConstructionExecution.ts`

Dans `completeConstruction()`, ajouter le case pour créer une `NukeExecution` :
```ts
case UnitType.AtomBomb:
case UnitType.HydrogenBomb:
case UnitType.MonArme:
  this.mg.addExecution(
    new NukeExecution(
      this.constructionType,
      player,
      this.tile,
      null,
      -1,
      0,
      this.rocketDirectionUp,
    ),
  );
  break;
```

**Fichier :** `src/core/execution/NukeExecution.ts`

Dans `detonate()`, exclure l'arme de la liste des unités détruites par l'explosion (sinon un missile en vol à proximité serait détruit) :
```ts
if (
  type === UnitType.AtomBomb ||
  // ...
  type === UnitType.MonArme
) {
  continue;
}
```

---

## 5. Configurer le raccourci clavier

**Fichier :** `src/client/InputHandler.ts`

Ajouter la touche dans `defaultKeybinds` et dans le tableau des raccourcis de construction :
```ts
buildMonArme: "KeyM",
// ...
{ key: "buildMonArme", type: UnitType.MonArme },
```

**Fichier :** `src/client/UserSettingModal.ts`

Ajouter la même entrée dans `defaultKeybinds` pour qu'elle soit configurable dans les paramètres.

---

## 6. Ajouter le sprite en vol

**Dossier :** `resources/sprites/`

Déposer un fichier PNG (format recommandé : 9x9 à 50x50 pixels, fond transparent).

**Fichier :** `src/client/graphics/SpriteLoader.ts`

```ts
const monArmeSprite = assetUrl("sprites/monarme.png");

const SPRITE_CONFIG: Partial<Record<UnitType | TrainTypeSprite, string>> = {
  // ...
  [UnitType.MonArme]: monArmeSprite,
};
```

---

## 7. Brancher le rendu client

Chaque section ci-dessous correspond à une couche de rendu distincte. Toutes sont nécessaires.

### Sprite en vol
**Fichier :** `src/client/graphics/layers/UnitLayer.ts`

```ts
case UnitType.AtomBomb:
case UnitType.HydrogenBomb:
case UnitType.MIRV:
case UnitType.MonArme:
  this.handleNuke(unit);
  break;
```

### Zones SAM visibles à la sélection
**Fichiers :** `src/client/graphics/layers/UnitDisplay.ts` et `src/client/graphics/layers/SAMRadiusLayer.ts`

Pour que les cercles de couverture SAM s'affichent lorsque l'arme est survolée dans le menu ou sélectionnée (ghost), deux endroits à modifier :

**`UnitDisplay.ts`** — dans le `@mouseenter` du menu de construction :
```ts
case UnitType.AtomBomb:
case UnitType.HydrogenBomb:
case UnitType.MonArme:  // ← ajouter ici
  this.eventBus?.emit(
    new ToggleStructureEvent([
      UnitType.MissileSilo,
      UnitType.SAMLauncher,
    ]),
  );
  break;
```

**`SAMRadiusLayer.ts`** — dans la condition `ghostShow` :
```ts
this.ghostShow =
  this.uiState.ghostStructure === UnitType.MissileSilo ||
  this.uiState.ghostStructure === UnitType.SAMLauncher ||
  this.uiState.ghostStructure === UnitType.City ||
  this.uiState.ghostStructure === UnitType.AtomBomb ||
  this.uiState.ghostStructure === UnitType.HydrogenBomb ||
  this.uiState.ghostStructure === UnitType.MonArme;  // ← ajouter ici
```

Les cercles sont colorés : vert (allié), jaune (allié d'un allié), rouge (ennemi).

---

### Explosion visuelle
**Fichier :** `src/client/graphics/layers/FxLayer.ts`

```ts
case UnitType.AtomBomb:
case UnitType.MonArme: {
  this.onNukeEvent(unit, 70); // second argument = rayon visuel de l'explosion
  break;
}
```

### Indicateur "missile en approche"
**Fichier :** `src/client/graphics/layers/DynamicUILayer.ts`

```ts
case UnitType.AtomBomb:
case UnitType.MonArme: {
  this.onBombEvent(unit);
  break;
}
```

### Aperçu de trajectoire au survol
**Fichier :** `src/client/graphics/layers/NukeTrajectoryPreviewLayer.ts`

Trois occurrences de la même condition à mettre à jour :
```ts
ghostStructure === UnitType.AtomBomb ||
ghostStructure === UnitType.HydrogenBomb ||
ghostStructure === UnitType.MonArme
```

### Ghost et direction de l'arc
**Fichier :** `src/client/graphics/layers/StructureIconsLayer.ts`

Trois endroits à modifier dans le même fichier :

1. `shouldPreserveGhostAfterBuild()` — preserve le ghost après placement pour pouvoir lancer plusieurs fois sans re-sélectionner :
```ts
return unitType === UnitType.AtomBomb || unitType === UnitType.HydrogenBomb || unitType === UnitType.MonArme;
```

2. Vérification de ciblage d'allié :
```ts
nukeType === UnitType.AtomBomb || nukeType === UnitType.HydrogenBomb || nukeType === UnitType.MonArme
```

3. Transmission de `rocketDirectionUp` :
```ts
unitType === UnitType.AtomBomb || unitType === UnitType.HydrogenBomb || unitType === UnitType.MonArme
  ? this.uiState.rocketDirectionUp
  : undefined
```

---

## 8. Ajouter l'icône dans le menu de construction

**Dossier :** `resources/images/`

Déposer l'icône (PNG ou SVG) qui apparaît dans la barre de construction.

**Fichier :** `src/client/graphics/layers/UnitDisplay.ts`

```ts
const monArmeIcon = assetUrl("images/MonArmeIcon.png");

// Dans le template HTML :
${this.renderUnitItem(
  monArmeIcon,
  null,
  UnitType.MonArme,
  "mon_arme",
  this.keybinds["buildMonArme"]?.key ?? "m",
)}
```

---

## 9. Ajouter les traductions

**Fichiers :** `resources/lang/en.json` et `resources/lang/fr.json`

```json
"unit_names": {
  "mon_arme": "Mon Arme"
},
"build_mon_arme": "Build Mon Arme",
"build_mon_arme_desc": "Description de l'arme"
```

### Cercle de rayon au survol
**Fichier :** `src/client/graphics/layers/StructureDrawingUtils.ts`

Dans la méthode qui construit le cercle de rayon (switch sur `type`), ajouter le case avant le `default` :
```ts
case UnitType.MonArme:
  radius = this.game.config().nukeMagnitudes(UnitType.MonArme).outer;
  break;
```

Mettre à jour également la condition `isNuke` juste en dessous pour que le cercle passe en rouge/orange lors du ciblage d'un allié :
```ts
const isNuke = type === UnitType.AtomBomb || type === UnitType.HydrogenBomb || type === UnitType.MonArme;
```

---

## Récapitulatif des fichiers modifiés

| Fichier | Rôle |
|---------|------|
| `src/core/game/Game.ts` | Déclaration du type, groupes Nukes/BuildableAttacks |
| `src/core/StatsSchemas.ts` | Inclusion dans NukeType |
| `src/core/configuration/DefaultConfig.ts` | Coût et rayon d'explosion |
| `src/core/game/PlayerImpl.ts` | Spawn via nukeSpawn |
| `src/core/execution/ConstructionExecution.ts` | Création de NukeExecution au lancement |
| `src/core/execution/NukeExecution.ts` | Exclusion de la liste de destruction |
| `src/client/InputHandler.ts` | Raccourci clavier |
| `src/client/UserSettingModal.ts` | Raccourci clavier configurable |
| `src/client/graphics/SpriteLoader.ts` | Sprite en vol |
| `src/client/graphics/layers/UnitLayer.ts` | Rendu du sprite en vol |
| `src/client/graphics/layers/FxLayer.ts` | Explosion visuelle |
| `src/client/graphics/layers/DynamicUILayer.ts` | Indicateur d'approche |
| `src/client/graphics/layers/NukeTrajectoryPreviewLayer.ts` | Aperçu de trajectoire |
| `src/client/graphics/layers/StructureIconsLayer.ts` | Ghost, direction d'arc, warning allié |
| `src/client/graphics/layers/UnitDisplay.ts` | Icône dans la barre de construction + trigger zones SAM au hover |
| `src/client/graphics/layers/SAMRadiusLayer.ts` | Affichage des cercles SAM en mode ghost |
| `resources/lang/en.json` + `fr.json` | Traductions |
| `resources/sprites/` | Sprite PNG en vol |
| `resources/images/` | Icône PNG/SVG du menu |

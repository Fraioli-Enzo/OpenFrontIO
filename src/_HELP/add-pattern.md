# Ajouter un nouveau motif de territoire (Skin)

Ce guide décrit la procédure complète pour ajouter un motif de territoire (skin) visible sur la carte. Les motifs sont des patterns binaires appliqués tuile par tuile : chaque pixel du pattern détermine si la tuile prend la couleur primaire ou secondaire du joueur.

---

## Vue d'ensemble

Le système repose sur trois couches :
1. **Données** — `cosmetics.json` liste tous les motifs disponibles
2. **Décodage** — `PatternDecoder` applique le pattern tuile par tuile en jeu
3. **Accès** — un système de "flares" contrôle qui peut utiliser quel motif

---

## Format binaire du pattern

Le champ `pattern` d'un motif est un bitmap encodé en **base64url**.

Structure des bytes :

| Position | Contenu |
|----------|---------|
| Byte 0 | Version (toujours `0x00`) |
| Byte 1 | bits 0-2 = scale, bits 3-7 = partie haute de la largeur |
| Byte 2 | bits 0-1 = partie basse de la largeur, bits 2-7 = hauteur |
| Byte 3+ | Bitmap : 1 bit par pixel, ligne par ligne, MSB en premier |

- **scale** : facteur de répétition. La tuile à la position `(x, y)` consulte le pixel `((x >> scale) % width, (y >> scale) % height)`. Scale = 2 signifie que chaque "pixel" du pattern couvre 4×4 tuiles en jeu.
- **0** = couleur primaire (territoire), **1** = couleur secondaire (bordure)
- Dimensions minimales : 2×2. Les valeurs stockées sont `width - 2` et `height - 2`.

**Fichier de référence :** `src/core/PatternDecoder.ts`

---

## 1. Encoder le pattern

Construire le binaire à la main ou via un script :

```
Byte 0: 0x00
Byte 1: (scale & 0x07) | ((widthMinus2 >> 2) << 3)    -- width en 7 bits total
Byte 2: ((widthMinus2 & 0x03) << 6) | (heightMinus2 & 0x3F)  -- attention : bits inversés, voir PatternDecoder.ts
Byte 3+: bitmap row by row
```

Puis encoder le tableau de bytes en **base64url** (sans padding `=`).

Pour tester rapidement sans toucher au serveur, utiliser les clés localStorage en dev :
- `dev-pattern` : données base64url du pattern
- `dev-primary` : couleur primaire hex (ex: `#3a7bd5`)
- `dev-secondary` : couleur secondaire hex (ex: `#1a3a6e`)

**Fichier de référence :** `src/core/game/UserSettings.ts` (lignes 164-177)

---

## 2. Ajouter le motif dans `cosmetics.json`

**Fichier :** `cosmetics.json` (servi par le backend)

```json
{
  "name": "mon_motif",
  "pattern": "<données base64url>",
  "colorPalettes": [
    { "name": "rouge", "isArchived": false },
    { "name": "bleu",  "isArchived": false }
  ],
  "affiliateCode": null,
  "product": null,
  "artist": "MonNom"
}
```

- `product: null` → motif gratuit (pas d'achat requis)
- `colorPalettes` → variantes de couleurs optionnelles ; `isArchived: true` masque la palette sauf si le joueur la possède déjà via flare
- `artist` → affiché dans l'UI de sélection

**Fichier de référence :** `src/core/CosmeticSchemas.ts`

---

## 3. Ajouter les traductions

**Fichiers :** `resources/lang/fr.json` et `resources/lang/en.json`

```json
"territory_patterns": {
  "pattern": {
    "mon_motif": "Mon Motif"
  }
}
```

---

## 4. Contrôler l'accès (flares)

L'accès à un motif est contrôlé par un système de "flares" côté serveur (`src/server/Privilege.ts`).

| Flare | Accès accordé |
|-------|---------------|
| `pattern:*` | Tous les motifs |
| `pattern:mon_motif` | Ce motif, toutes palettes non archivées |
| `pattern:mon_motif:rouge` | Ce motif, palette "rouge" uniquement |

Pour un motif **libre** (accessible à tous sans achat), accorder le flare `pattern:mon_motif` à tous les joueurs au moment de l'inscription ou via une règle globale côté serveur.

Pour un motif **premium**, renseigner le champ `product` dans `cosmetics.json` avec les métadonnées Stripe. Le flare est accordé automatiquement après paiement.

---

## 5. Comment le rendu fonctionne en jeu

1. `GameView` / `PlayerView` initialise un `PatternDecoder` pour chaque joueur à partir de ses cosmétiques résolus.
2. À chaque tuile, `TerritoryLayer` appelle `owner.territoryColor(tile)`.
3. `territoryColor` appelle `decoder.isPrimary(x, y)` :
   - `true` → couleur primaire (territoire)
   - `false` → couleur secondaire (bordure/secondaire)
4. Le pattern est ainsi tilé sur tout le territoire du joueur.

**Fichiers de référence :**
- `src/core/game/GameView.ts` — résolution du pattern par joueur
- `src/client/graphics/layers/TerritoryLayer.ts` — rendu tuile par tuile

---

## Récapitulatif des fichiers impliqués

| Fichier | Rôle |
|---------|------|
| `cosmetics.json` | Déclaration du motif (données + métadonnées) |
| `src/core/PatternDecoder.ts` | Décodage du bitmap et logique `isPrimary` |
| `src/core/CosmeticSchemas.ts` | Validation du schéma (Zod) |
| `src/core/game/UserSettings.ts` | Sélection persistée en localStorage + mode dev |
| `src/client/Cosmetics.ts` | Chargement depuis l'API et résolution de l'accès |
| `src/server/Privilege.ts` | Validation des flares côté serveur |
| `src/core/game/GameView.ts` | Initialisation du `PatternDecoder` par joueur |
| `src/client/graphics/layers/TerritoryLayer.ts` | Rendu tuile par tuile en jeu |
| `src/client/TerritoryPatternsModal.ts` | UI de sélection du motif |
| `src/client/components/PatternButton.ts` | Prévisualisation dans le modal |
| `resources/lang/fr.json` + `en.json` | Traductions |





Tester dans le navigateur
Coller dans la console (F12) avant de lancer une partie :


// Damier
localStorage.setItem("dev-pattern", "AAMABg");
localStorage.setItem("dev-primary", "#4a90d9");
localStorage.setItem("dev-secondary", "#1a3a6e");

// OU Rayures
localStorage.setItem("dev-pattern", "AAIADA");
localStorage.setItem("dev-primary", "#4a90d9");
localStorage.setItem("dev-secondary", "#1a3a6e");
Pour effacer :


localStorage.removeItem("dev-pattern");
localStorage.removeItem("dev-primary");
localStorage.removeItem("dev-secondary");

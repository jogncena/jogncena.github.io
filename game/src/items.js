// Items, Synergien und Basiswerte des Bären
export function baseStats() {
  return {
    maxHp: 6, damage: 3.5, dmgMult: 1, fireDelay: 0.42, shotSpeed: 400, range: 300, speed: 190, shotSize: 1, luck: 0,
    multishot: 1, pierce: false, homing: 0, bounce: false, poison: false, burn: false, slow: false, chain: false,
    split: 0, boomerang: false, spectral: false, knockback: 1, crit: 0, thorns: false, armor: 0, magnet: false,
    bloodlust: false, howl: false, fireflies: 0, fireflyDmg: 3, boneChain: 0, cubs: 0, cubShots: 1, lightBonus: 0,
    explodeOnDeath: false, size: 1, vuln: 0, lifesteal: 0, chainOnBounce: false,
  };
}

// pool: wo das Item auftauchen kann. dark: Teufelspakt im Schrein (kostet Herzcontainer, macht wild)
export const ITEMS = {
  hook:       { name: "Rostiger Haken", desc: "Durchbohrt alles", pool: ["treasure", "shop"], apply: (s) => { s.pierce = true; s.damage += 0.3; } },
  fisheye:    { name: "Fischauge", desc: "Es sieht, was du jagst", pool: ["treasure", "shop"], apply: (s) => { s.homing = Math.max(s.homing, 2.2); } },
  trident:    { name: "Dreizack", desc: "Drei auf einen Streich", pool: ["treasure"], apply: (s) => { s.multishot += 2; s.fireDelay *= 1.3; } },
  twinclaw:   { name: "Zwillingskralle", desc: "Doppelt hält besser", pool: ["treasure", "shop"], apply: (s) => { s.multishot += 1; } },
  crabclaw:   { name: "Krebsschere", desc: "Schaden hoch", pool: ["treasure", "shop", "boss"], apply: (s) => { s.damage += 1; } },
  fin:        { name: "Schnelle Flosse", desc: "Tempo hoch", pool: ["treasure", "shop", "boss"], apply: (s) => { s.speed += 30; s.shotSpeed += 50; } },
  beavertooth:{ name: "Biberzahn", desc: "Schlagfrequenz hoch", pool: ["treasure", "shop", "boss"], apply: (s) => { s.fireDelay *= 0.75; } },
  pebble:     { name: "Flusskiesel", desc: "Hiebe prallen ab", pool: ["treasure", "shop"], apply: (s) => { s.bounce = true; s.range += 60; } },
  jelly:      { name: "Brennende Qualle", desc: "Giftige Krallen", pool: ["treasure", "shop"], apply: (s) => { s.poison = true; } },
  firefly:    { name: "Glühwürmchenglas", desc: "Kleine Lichter beschützen dich", pool: ["treasure", "shop"], apply: (s) => { s.fireflies += 2; s.lightBonus += 40; } },
  belly:      { name: "Dicker Bauch", desc: "+1 Herz, dicke Hiebe", pool: ["treasure", "boss"], apply: (s, g) => { s.maxHp += 2; g.heal(99); s.shotSize += 0.25; } },
  eel:        { name: "Zitteraal", desc: "Blitze springen über", pool: ["treasure", "shop"], apply: (s) => { s.chain = true; } },
  moonstone:  { name: "Mondstein", desc: "Glück und kritische Treffer", pool: ["treasure", "shop", "boss"], apply: (s) => { s.luck += 1; s.crit += 0.12; } },
  icefish:    { name: "Eisfisch", desc: "Verlangsamt Gegner", pool: ["treasure", "shop"], apply: (s) => { s.slow = true; } },
  flint:      { name: "Feuerstein", desc: "Brennende Krallen", pool: ["treasure", "shop"], apply: (s) => { s.burn = true; } },
  eagle:      { name: "Adlerfeder", desc: "Reichweite und Tempo hoch", pool: ["treasure", "shop", "boss"], apply: (s) => { s.range += 120; s.shotSpeed += 80; } },
  splitclaw:  { name: "Splitterkralle", desc: "Hiebe zersplittern", pool: ["treasure"], apply: (s) => { s.split = Math.max(s.split, 2); } },
  shell:      { name: "Bumerangmuschel", desc: "Was geht, kommt zurück", pool: ["treasure", "shop"], apply: (s) => { s.boomerang = true; s.range += 60; } },
  cub:        { name: "Bärenjunges", desc: "Ein kleiner Begleiter", pool: ["treasure", "shop"], apply: (s) => { s.cubs += 1; } },
  soulsalmon: { name: "Seelenlachs", desc: "Hiebe durch Stein", pool: ["treasure", "shop"], apply: (s) => { s.spectral = true; s.damage += 0.5; } },
  bonechain:  { name: "Knochenkette", desc: "Blockt Geschosse", pool: ["treasure", "shop"], apply: (s) => { s.boneChain += 1; } },
  goldscale:  { name: "Goldene Schuppe", desc: "Reichtum und Glück", pool: ["treasure", "shop"], apply: (s, g) => { s.luck += 1; g.run.shells += 10; } },
  magnet:     { name: "Magnetstein", desc: "Beute kommt zu dir", pool: ["treasure", "shop"], apply: (s) => { s.magnet = true; } },
  thorns:     { name: "Dornenpelz", desc: "Wer dich trifft, blutet", pool: ["treasure", "shop"], apply: (s) => { s.thorns = true; s.armor += 0.05; } },
  giant:      { name: "Riesenwuchs", desc: "Groß, stark, langsam", pool: ["treasure", "boss"], apply: (s, g) => { s.size += 0.22; s.damage += 1.5; s.speed -= 20; s.maxHp += 2; g.heal(2); s.knockback += 0.5; } },
  tiny:       { name: "Winzling", desc: "Klein und flink", pool: ["treasure", "shop"], apply: (s) => { s.size -= 0.18; s.speed += 35; s.fireDelay *= 0.85; s.damage -= 0.3; } },
  howl:       { name: "Wolfsgeheul", desc: "Jeder 6. Hieb bebt", pool: ["treasure"], apply: (s) => { s.howl = true; } },
  bloodlust:  { name: "Blutrausch", desc: "Töten heilt", pool: ["treasure", "shop"], apply: (s) => { s.bloodlust = true; } },
  furcoat:    { name: "Dickes Winterfell", desc: "+1 Herz, Rüstung", pool: ["treasure", "boss"], apply: (s, g) => { s.maxHp += 2; g.heal(2); s.armor += 0.12; } },
  lantern:    { name: "Grubenlampe", desc: "Licht in der Tiefe", pool: ["treasure", "shop", "boss"], apply: (s) => { s.lightBonus += 140; s.luck += 0.5; } },
  salmonroe:  { name: "Lachsrogen", desc: "Neues Leben", pool: ["treasure", "boss"], apply: (s, g) => { s.maxHp += 2; g.heal(4); } },
  // dunkle Items (Schrein)
  blackhoney: { name: "Schwarzer Honig", desc: "Süß. Zu süß.", pool: ["shrine"], dark: 1, wild: 15, apply: (s) => { s.damage += 2; } },
  rage:       { name: "Rasender Zorn", desc: "Schneller. Wütender.", pool: ["shrine"], dark: 2, wild: 20, apply: (s) => { s.fireDelay *= 0.6; s.damage += 1; } },
  hungerfang: { name: "Hungerzahn", desc: "Jeder Biss nährt", pool: ["shrine"], dark: 1, wild: 20, apply: (s) => { s.dmgMult *= 1.4; s.lifesteal += 0.08; } },
  skinmask:   { name: "Fellmaske", desc: "Sie fürchten dich", pool: ["shrine"], dark: 1, wild: 15, apply: (s) => { s.vuln += 0.3; } },
  deadeye:    { name: "Totes Auge", desc: "Nichts entkommt", pool: ["shrine"], dark: 1, wild: 15, apply: (s) => { s.homing = Math.max(s.homing, 3); s.crit += 0.25; } },
};

// Aktive Items (Leertaste)
export const ACTIVES = {
  roar:      { name: "Brüllen", desc: "Betäubt alle Gegner", charge: 3 },
  beehive:   { name: "Bienenstock", desc: "Wütende Bienen jagen für dich", charge: 4 },
  wildheart: { name: "Wildes Herz", desc: "Kurzer Blutrausch. Macht wild.", charge: 3 },
  net:       { name: "Fischernetz", desc: "Fängt Geschosse, lähmt Gegner", charge: 2 },
};

export const SYNERGIES = [
  { id: "hunt", name: "Jägerinstinkt", needs: ["hook", "fisheye"], apply: (s) => { s.damage += 0.75; s.homing += 1; } },
  { id: "storm", name: "Gewitterkiesel", needs: ["eel", "pebble"], apply: (s) => { s.chainOnBounce = true; s.damage += 0.5; } },
  { id: "swamp", name: "Sumpfgas", needs: ["jelly", "flint"], apply: (s) => { s.explodeOnDeath = true; } },
  { id: "fan", name: "Fächer der Tiefe", needs: ["trident", "splitclaw"], apply: (s) => { s.split = 3; } },
  { id: "swarm", name: "Leuchtschwarm", needs: ["firefly", "lantern"], apply: (s) => { s.fireflies += 2; s.fireflyDmg *= 2; } },
  { id: "pack", name: "Rudel", needs: ["cub", "howl"], apply: (s) => { s.cubShots = 3; s.cubs += 1; } },
  { id: "tide", name: "Gezeiten", needs: ["shell", "hook"], apply: (s) => { s.damage += 1; } },
  { id: "colossus", name: "Koloss", needs: ["giant", "belly"], apply: (s, g) => { s.maxHp += 2; g.heal(2); s.knockback += 1; s.thorns = true; } },
  { id: "ghost", name: "Geisterjagd", needs: ["soulsalmon", "fisheye"], apply: (s) => { s.crit += 0.15; } },
  { id: "beast", name: "Bestienherz", needs: ["blackhoney", "hungerfang"], wild: 10, apply: (s) => { s.damage += 1.5; } },
  { id: "frost", name: "Frostbrand", needs: ["icefish", "flint"], apply: (s) => { s.damage += 0.75; s.slow = true; } },
  { id: "storm2", name: "Kettenblitz", needs: ["eel", "twinclaw"], apply: (s) => { s.fireDelay *= 0.9; } },
];

export function itemPool(pool, owned) {
  return Object.keys(ITEMS).filter((id) => ITEMS[id].pool.includes(pool) && !owned.includes(id));
}

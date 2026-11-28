// Ebenen, Story, Begegnungen und Enden
export const FLOORS = [
  {
    id: "ufer", name: "Das Flussufer", sub: "Ebene I",
    intro: [
      "Seit dem letzten Vollmond ist der Fluss verstummt.",
      "Kein Lachs springt mehr gegen die Strömung.",
      "Der Bär folgt dem Wasser flussabwärts – dorthin, wo die Fische verschwunden sind.",
    ],
    floor: { base: "#6d8a4a", light: "#8fae5e", dark: "#4b6634", accent: "#a58c5a", detail: "grass" },
    wall: { style: "bank", base: "#5a4630", top: "#6f9a48", dark: "#33261a" },
    darkness: 0.05, lightRadius: 520, tint: null, gore: 0.35, particles: "pollen",
    enemies: [["fly", 4], ["crab", 4], ["toad", 3], ["gull", 2]],
    boss: "crabQueen",
    drone: { freq: 110, detune: 4, cutoff: 900, gain: 0.04 },
  },
  {
    id: "wald", name: "Der Dunkelwald", sub: "Ebene II",
    intro: [
      "Zwischen den Bäumen liegt ein Geruch von Eisen.",
      "Die Wölfe heulen nicht mehr nach dem Mond. Sie heulen vor Hunger.",
      "Irgendetwas frisst den Wald von innen.",
    ],
    floor: { base: "#3e4a2c", light: "#56653a", dark: "#262f1b", accent: "#7a5a2c", detail: "leaves" },
    wall: { style: "forest", base: "#2b2418", top: "#2f4424", dark: "#14110b" },
    darkness: 0.38, lightRadius: 380, tint: "rgba(30,50,40,0.12)", gore: 0.6, particles: "leaves",
    enemies: [["fly", 2], ["wolf", 4], ["owl", 3], ["wasp", 3], ["toad", 1]],
    boss: "alphaWolf",
    drone: { freq: 82, detune: 7, cutoff: 600, gain: 0.05 },
  },
  {
    id: "hoehle", name: "Die versunkenen Höhlen", sub: "Ebene III",
    intro: [
      "Der Fluss stürzt in die Erde.",
      "Hier unten leuchten nur Pilze – und Augen.",
      "Die Knochen am Boden sind zu groß für Fische.",
    ],
    floor: { base: "#3d4250", light: "#545a6b", dark: "#23262f", accent: "#3f7c8a", detail: "stone" },
    wall: { style: "cave", base: "#2a2c35", top: "#3b3e4a", dark: "#121318" },
    darkness: 0.72, lightRadius: 280, tint: "rgba(20,40,70,0.18)", gore: 0.85, particles: "drip",
    enemies: [["bat", 4], ["spider", 3], ["worm", 3], ["wolf", 1]],
    boss: "pike",
    drone: { freq: 61, detune: 11, cutoff: 420, gain: 0.06 },
  },
  {
    id: "fabrik", name: "Die Konservenfabrik", sub: "Ebene IV",
    intro: [
      "Am Ende der Höhle: Licht. Kaltes, summendes Licht.",
      "Förderbänder. Haken. Tausende leere Augen in Blechdosen.",
      "Hier sind die Fische hin. Und nicht nur die Fische.",
    ],
    floor: { base: "#4a4744", light: "#615d58", dark: "#2b2927", accent: "#7a2a22", detail: "factory" },
    wall: { style: "brick", base: "#4a2c24", top: "#5c3a2e", dark: "#1d1210" },
    darkness: 0.6, lightRadius: 300, tint: "rgba(90,20,10,0.16)", gore: 1.2, particles: "ash",
    enemies: [["rat", 4], ["saw", 2], ["flayed", 3], ["spider", 1], ["bat", 1]],
    boss: "trapper",
    drone: { freq: 55, detune: 15, cutoff: 700, gain: 0.06 },
  },
  {
    id: "schlund", name: "Der Schlund", sub: "Ebene V",
    intro: [
      "Unter der Fabrik schlägt etwas. Langsam. Wie ein Herz.",
      "Der Hunger hat einen Körper.",
      "Und er kennt deinen Namen.",
    ],
    floor: { base: "#4a1e24", light: "#6b2a30", dark: "#240c10", accent: "#c0a080", detail: "flesh" },
    wall: { style: "flesh", base: "#3a1218", top: "#5a1c24", dark: "#14050a" },
    darkness: 0.78, lightRadius: 260, tint: "rgba(120,0,20,0.2)", gore: 1.6, particles: "spores",
    enemies: [["shade", 4], ["flayed", 3], ["bat", 2], ["worm", 2]],
    boss: "hunger",
    drone: { freq: 41, detune: 19, cutoff: 500, gain: 0.07 },
  },
];

// Begegnungen: pro Ebene eine Story-Entscheidung. Effekte werden in game.js ausgeführt.
export const ENCOUNTERS = [
  {
    npc: "otter",
    text: "Ein alter Otter, mager bis auf die Knochen, umklammert einen letzten kleinen Fisch.",
    left: { label: "Teilen", desc: "Lass ihm den Fisch. Er erzählt dir, was er gesehen hat.", effect: "compassion" },
    right: { label: "Nehmen", desc: "Nimm dir den Fisch. Du hast Hunger.", effect: "takeFish" },
    after: { compassion: "„Folge dem Geruch von Eisen…“, flüstert der Otter.", takeFish: "Der Otter sieht dir nach. Er sagt nichts mehr." },
  },
  {
    npc: "wolfPup",
    text: "Eine Wölfin liegt in einer Drahtschlinge. Hinter ihr winseln zwei Welpen.",
    left: { label: "Befreien", desc: "Der Draht schneidet in deine Tatzen (−½ Herz).", effect: "freeWolf" },
    right: { label: "Fressen", desc: "Sie ist schwach. Du bist es nicht. (volle Heilung, +Schaden)", effect: "devour" },
    after: { freeWolf: "Die Wölfin leckt deine Wunde. Dann verschwindet sie im Dunkel.", devour: "Es schmeckt nach Eisen. Die Welpen schreien lange." },
  },
  {
    npc: "echo",
    text: "Ein leuchtender Umriss einer Bärin. Sie summt ein Lied, das du kennst.",
    left: { label: "Zuhören", desc: "Erinnere dich an früher.", effect: "memory" },
    right: { label: "Verscheuchen", desc: "Erinnerungen machen schwach. Nimm, was sie bewacht.", effect: "darkGift" },
    after: { memory: "„Der Fluss gibt, solange du nicht alles nimmst.“", darkGift: "Das Lied bricht ab. Zurück bleibt ein schwarzer Krug." },
  },
  {
    npc: "cages",
    text: "Käfige, übereinander gestapelt. Füchse, Dachse, ein Luchs. Sie starren dich an.",
    left: { label: "Aufbrechen", desc: "Kostet Kraft und Zeit (−1 Herz), aber sie sind frei.", effect: "freeCages" },
    right: { label: "Weitergehen", desc: "Nimm die Muscheln vom Wärtertisch. (+15 Muscheln)", effect: "leaveCages" },
    after: { freeCages: "Die Tiere fliehen in alle Richtungen. Einer bleibt kurz stehen und nickt.", leaveCages: "Hinter dir klappern die Gitter. Lange." },
  },
];

// Enden: werden nach dem letzten Boss ausgewählt
export const ENDINGS = {
  song: {
    title: "Das Lied des Flusses",
    tag: "Wahres Ende",
    text: [
      "Der Hunger zerfällt zu Schlamm und Licht.",
      "Durch die Risse der Fabrik dringt Wasser – erst ein Rinnsal, dann ein Strom.",
      "Die Tiere, die du befreit hast, warten am Ufer. Die Wölfin. Der Otter. Der Luchs.",
      "Im Frühling springen die Lachse wieder. Und eine Bärin summt ein altes Lied.",
    ],
  },
  home: {
    title: "Heimkehr",
    tag: "Gutes Ende",
    text: [
      "Der Hunger ist tot. Die Maschinen schweigen.",
      "Der Fluss findet langsam seinen Weg zurück.",
      "Du kehrst heim, müde und vernarbt. Aber du bist noch du.",
    ],
  },
  empty: {
    title: "Der leere Fluss",
    tag: "Neutrales Ende",
    text: [
      "Du hast gesiegt. Der Schlund ist still.",
      "Doch als du zurückkehrst, ist das Flussbett trocken.",
      "Manche Dinge lassen sich nicht zurückholen. Du wartest trotzdem. Jeden Frühling.",
    ],
  },
  beast: {
    title: "Die Bestie",
    tag: "Dunkles Ende",
    text: [
      "Du reißt das Herz des Hungers heraus – und frisst es.",
      "Es ist warm. Es ist gut. Es ist nicht genug.",
      "Am nächsten Morgen spricht man im Wald von einem neuen Hunger.",
      "Er hat braunes Fell und trägt einen Fisch im Maul.",
    ],
  },
};

export function chooseEnding(stats) {
  if (stats.wildness >= 60) return "beast";
  if (stats.compassion >= 4 && stats.memories >= 1 && stats.wildness < 25) return "song";
  if (stats.compassion >= 2 && stats.wildness < 50) return "home";
  return "empty";
}

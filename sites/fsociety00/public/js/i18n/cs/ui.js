// Czech text: the interface around the story (launch and power panels, skip control, trace HUD, terminal, quick bar,
// source viewer, trust choice prompt). CLAUDE'S DRAFT, for the owner to proofread (phase 10). Keys are the English
// text (see ../../i18n.js).

export default {
  // power-ui.js: the launch and reboot sequences (the static texts are in cs/index.html)
  'NEGOTIATING DISPLAY MODE': 'NASTAVUJI REŽIM DISPLEJE',
  'VERIFYING LOCAL CONSOLE': 'OVĚŘUJI MÍSTNÍ KONZOLI',
  'OPENING GUEST SESSION': 'OTEVÍRÁM RELACI HOSTA',
  'DISPLAY RAILS ONLINE': 'NAPÁJENÍ DISPLEJE ZAPNUTO',
  'FRAME BUFFER SYNCHRONIZED': 'SNÍMKOVÝ BUFFER SYNCHRONIZOVÁN',
  'LOCAL CONSOLE MOUNTED': 'MÍSTNÍ KONZOLE PŘIPOJENA',
  'GUEST SESSION READY': 'RELACE HOSTA PŘIPRAVENA',
  'LINK STABLE': 'SPOJENÍ STABILNÍ',
  '[ INITIALIZE SYSTEM ]': '[ INICIALIZOVAT SYSTÉM ]',
  'FSOCIETY00 // EMERGENCY SHUTDOWN': 'FSOCIETY00 // NOUZOVÉ VYPNUTÍ',
  'RESTORING<br>CONSOLE': 'OBNOVUJI<br>KONZOLI',
  'LOCAL DISPLAY <span>///</span> LINK INITIALIZATION': 'MÍSTNÍ DISPLEJ <span>///</span> NAVAZUJI SPOJENÍ',
  '[ REINITIALIZING... ]': '[ NOVÁ INICIALIZACE... ]',
  'SESSION<br>TERMINATED': 'RELACE<br>UKONČENA',
  'REMOTE SESSION CLOSED <span>///</span> LOCAL DISPLAY OFFLINE': 'VZDÁLENÁ RELACE UZAVŘENA <span>///</span> MÍSTNÍ DISPLEJ ODPOJEN',
  'AWAITING LOCAL INPUT': 'ČEKÁM NA MÍSTNÍ VSTUP',
  '[ REBOOT SYSTEM ]': '[ RESTARTOVAT SYSTÉM ]',
  'LOCAL CONSOLE RESTORED': 'MÍSTNÍ KONZOLE OBNOVENA',

  // skip-control.js (the smoke test matches the English label's last word; the Czech one ends the same way per kind)
  'HOLD TO SKIP BOOT': 'PODRŽ: PŘESKOČIT START',
  'HOLD TO SKIP INTRO': 'PODRŽ: PŘESKOČIT ÚVOD',
  'HOLD TO SKIP SEQUENCE': 'PODRŽ: PŘESKOČIT SEKVENCI',
  'Hold for {seconds} seconds to skip the boot sequence': 'Podrž {seconds} sekundy a přeskočíš start systému',
  'Hold for {seconds} seconds to skip the story intro': 'Podrž {seconds} sekundy a přeskočíš úvod příběhu',
  'Hold for {seconds} seconds to skip the trace sequence': 'Podrž {seconds} sekundy a přeskočíš sekvenci dohledání',

  // trace.js: the HUD label
  'TRACE ETA': 'TRASOVÁNÍ ZA',
  'TRACE PENDING': 'TRASOVÁNÍ ČEKÁ',
  'TRACE HELD': 'TRASOVÁNÍ STOJÍ',
  'TRACE COMPLETE': 'TRASOVÁNÍ DOKONČENO',
  'TRACE CLOSED': 'TRASOVÁNÍ UZAVŘENO',

  // the terminal, the quick bar, the source viewer, screen-reader announcements
  'terminal': 'terminál',
  'Quick commands': 'Rychlé příkazy',
  'Previous command': 'Předchozí příkaz',
  'Next command': 'Další příkaz',
  'Run the prompt': 'Spustit příkaz',
  '◂ back': '◂ zpět',
  'SOURCE :: {name} :: {n} line|SOURCE :: {name} :: {n} lines': [
    'ZDROJ :: {name} :: {n} řádek', 'ZDROJ :: {name} :: {n} řádky', 'ZDROJ :: {name} :: {n} řádků',
  ],
  '[ CLOSE ]': '[ ZAVŘÍT ]',
  'Source of {name}, {n} line. q or Escape closes it.|Source of {name}, {n} lines. q or Escape closes it.': [
    'Zdroj {name}, {n} řádek. Zavřeš ho klávesou q nebo Escape.',
    'Zdroj {name}, {n} řádky. Zavřeš ho klávesou q nebo Escape.',
    'Zdroj {name}, {n} řádků. Zavřeš ho klávesou q nebo Escape.',
  ],
  '{name} says: {text}': '{name} říká: {text}',

  // story-choices.js (the options themselves are commands and stay English)
  'command not found: {command}': 'příkaz nenalezen: {command}',
  'try: {options}': 'zkus: {options}',
};

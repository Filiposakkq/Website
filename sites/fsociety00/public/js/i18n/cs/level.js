// Czech text: the Level 01 shell (level01.js, story-data/level01.js, commands.js, the summaries of the system
// commands in system-commands.js). CLAUDE'S DRAFT, for the owner to proofread (phase 10). Keys are the English text
// (see ../../i18n.js). Commands, usage lines, file names and machine output (ps, netstat, ifconfig, auth.log, uname,
// date, whoami) stay English. Lines shared with the story (`the key is not in this system.`, …) are in story.js.

export default {
  // commands.js: help and unknown words
  'commands:': 'příkazy:',
  'system:': 'systém:',
  'board commands:': 'příkazy nástěnky:',
  'type help': 'napiš help',

  // level01.js: command summaries (help)
  'this list': 'tento seznam',
  'list files': 'vypíše soubory',
  'read a file': 'přečte soubor',
  'try a key on sdb9': 'zkusí klíč na sdb9',
  'ask for help (-{cost}s)': 'požádá o nápovědu (-{cost} s)',
  'show monitoring status': 'ukáže stav sledování',
  'review the evidence and decision log': 'projde důkazy a záznam rozhodnutí',
  'list the page files, or open one in the viewer': 'vypíše soubory stránky, nebo jeden otevře v prohlížeči',
  'validate the backchannel (read its note first)': 'ověří zpětný kanál (nejdřív si přečti jeho zprávu)',
  'quarantine pts/1 (read its log first)': 'dá pts/1 do karantény (nejdřív si přečti jeho log)',
  'close the guest session': 'zavře relaci hosta',

  // system-commands.js: summaries (the output itself is machine output and stays English)
  'who you are on this machine': 'kdo jsi na tomhle stroji',
  'print the working directory': 'vypíše pracovní adresář',
  'show the system date': 'ukáže systémové datum',
  'list processes': 'vypíše procesy',
  'list network connections': 'vypíše síťová spojení',
  'show network interfaces': 'ukáže síťová rozhraní',
  'earlier commands': 'dřívější příkazy',
  'system information': 'informace o systému',
  'print text': 'vypíše text',
  'clear the screen': 'vymaže obrazovku',

  // level01.js: messages
  'A shadowed, hooded figure appears in the background.': 'V pozadí se objeví zastíněná postava v kapuci.',
  'elliot echo: image could not be loaded.': 'elliot echo: obrázek se nepodařilo načíst.',
  'usage: {usage}': 'použití: {usage}',
  'cat: {file}: No such file or directory': 'cat: {file}: Soubor nebo adresář neexistuje',
  'source clue not found in this file.': 'v tomhle souboru stopa není.',
  'source: could not read {file}: {error}': 'source: {file} nejde přečíst: {error}',
  'unlock: invalid key. attempts left: {n}': 'unlock: neplatný klíč. zbývající pokusy: {n}',
  'no more hints.': 'další nápověda už není.',
  '[trace -{secs}s]': '[trasování -{secs} s]',
  'The final fragment was revealed by the hint sequence.': 'Poslední část odhalila série nápověd.',
  'trace:  ACTIVE': 'trasování: AKTIVNÍ',
  'trace:  CLOSING': 'trasování: UZAVÍRÁ SE',
  'eta:    {clock}': 'zbývá:     {clock}',
  'relays: {n} / {total}': 'relé:      {n} / {total}',
  'read each with: cat page/<file>   or view it with: source <file>': 'každý přečteš: cat page/<file>   nebo zobrazíš: source <file>',
  'source: {file}: no such page file (try: source map)': 'source: {file}: takový soubor stránky není (zkus: source map)',
  '[viewer] {name} :: q or Esc closes it': '[prohlížeč] {name} :: zavřeš ho q nebo Esc',
  'found in the source viewer ({name})': 'nalezeno v prohlížeči zdroje ({name})',
  '{mark} margin note found: added to the case file': '{mark} nalezena poznámka na okraji: přidána do spisu',
  'relay: read inbox/001.msg before you validate its claim.': 'relay: než ověříš jeho tvrzení, přečti si inbox/001.msg.',
  '[route] abort maps to pts/0; the backchannel recommends inspected cleanup.': '[trasa] abort míří na pts/0; zpětný kanál doporučuje úklid až po kontrole.',
  '[branch] `cat ghost.sh` is still the only way to inspect the payload.': '[větev] `cat ghost.sh` je pořád jediný způsob, jak obsah skriptu prozkoumat.',
  'isolate: inspect watcher/session.log before changing the route.': 'isolate: než změníš trasu, prohlédni si watcher/session.log.',
  '[route] pts/1 quarantined. guest shell remains under local control.': '[trasa] pts/1 v karanténě. shell hosta zůstává pod místní kontrolou.',
  '[branch] abort would still hand control to the remote operator.': '[větev] abort by pořád předal kontrolu vzdálenému operátorovi.',
  'sdb9: integrity check failed, using sealed key': 'sdb9: kontrola integrity selhala, použit zapečetěný klíč',

  // story-data/level01.js: hints
  'three parts. inspect the page layers: markup, styles, and script.': 'tři části. prozkoumej vrstvy stránky: značky, styly a skript.',
  'on desktop try ctrl+u or dev tools. on mobile use `source map` here, then read each listed file.':
    'na počítači zkus ctrl+u nebo vývojářské nástroje. na mobilu tady použij `source map` a pak si přečti každý vypsaný soubor.',
  'the markup comment, a CSS custom property, and the JavaScript console each hold one part.':
    'komentář ve značkách, vlastní proměnná CSS a konzole JavaScriptu: každý drží jednu část.',

  // story-data/level01.js: the files
  'sdb9 is sealed with a three-part key.': 'sdb9 je zapečetěný třídílným klíčem.',
  'it is in the page that shows you this system.': 'je ve stránce, která ti tenhle systém ukazuje.',
  'part 1 :: the skeleton under the skin.': 'část 1 :: kostra pod kůží.',
  'part 2 :: the skin itself.': 'část 2 :: kůže samotná.',
  'part 3 :: what it whispers when no one is looking.': 'část 3 :: co šeptá, když se nikdo nedívá.',
  'join the parts with dashes. then unlock.': 'spoj části pomlčkami. pak unlock.',
  'they never delete anything.': 'nikdy nic nemažou.',
  'they overwrite. then they make sure': 'přepisují. a pak se postarají,',
  'nobody remembers there was something to overwrite.': 'aby si nikdo nepamatoval, že tam bylo co přepsat.',
  'target:   /dev/sdb9': 'cíl:      /dev/sdb9',
  'status:   LOCKED': 'stav:     ZAMČENO',
  'attempts: {n}': 'pokusy:   {n}',
  'key:      #####-#####-####   (3 parts)': 'klíč:     #####-#####-####   (3 části)',
  'pts/1 keeps telling you to type abort.': 'pts/1 ti pořád opakuje, ať napíšeš abort.',
  'that closes the guest shell, not the remote operator.': 'tím zavřeš shell hosta, ne vzdáleného operátora.',
  'read the cleanup script before you trust either channel.': 'než uvěříš kterémukoli kanálu, přečti si úklidový skript.',
  'operator: watcher // session: pts/1': 'operátor: watcher // relace: pts/1',
  'attached: before guest login': 'připojen: před přihlášením hosta',
  'request: abort guest session': 'požadavek: abort relace hosta',
  'note: abort returns control to the remote operator.': 'poznámka: abort vrací kontrolu vzdálenému operátorovi.',
  'countermeasure: isolate pts/1 before cleanup.': 'protiopatření: před úklidem izolovat pts/1.',
  'SOURCE MAP :: /page': 'MAPA ZDROJŮ :: /page',
  '  index.html       markup comment': '  index.html       komentář ve značkách',
  '  styles.css       root custom property': '  styles.css       vlastní proměnná v :root',
  '  js/source.js     console whisper': '  js/source.js     šepot v konzoli',
};

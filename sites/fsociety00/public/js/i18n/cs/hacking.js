// Czech text: the hacking commands scan, intercept, dump, decrypt, connect (hacking-commands.js, story-data/hacking.js)
// and the trace path labels. CLAUDE'S DRAFT, for the owner to proofread (phase 10). Keys are the English text (see
// ../../i18n.js). Terminal style: lowercase, terse, at most about 34 characters on a phone. Commands, codes (e11),
// file names, addresses, the `[enc]` and `[ok]` tags, packet rows, dumped files and decrypted frames stay English.
// The command summaries for `help` (map the network, …) are here too.

export default {
  // hacking-commands.js: help summaries
  'map the network': 'zmapuje síť',
  'capture packets': 'zachytí pakety',
  'read a scanned file': 'přečte nalezený soubor',
  'open an encrypted node': 'otevře šifrovaný uzel',
  'link two clues': 'spojí dvě stopy',

  // story-data/hacking.js: scan (the table keeps its columns)
  'scan: 10.0.2.0/24': 'scan: 10.0.2.0/24',
  '  10.0.2.15      guest (you)': '  10.0.2.15      host (ty)',
  '  192.0.2.66     eth0:1 rogue': '  192.0.2.66     eth0:1 cizí',
  '  198.51.100.7   pts/1 watcher': '  198.51.100.7   pts/1 watcher',
  '  203.0.113.███  :4444 open': '  203.0.113.███  :4444 otevřený',
  'deep scan: relay segment': 'hluboký scan: segment relé',
  '  198.51.100.12  relay, ssh closed': '  198.51.100.12  relé, ssh zavřené',
  '  203.0.113.7    relay, ssh closed': '  203.0.113.7    relé, ssh zavřené',
  '  mem            trace-agent page': '  mem            stránka trace-agent',
  'scan: nothing new on this segment.': 'scan: na segmentu nic nového.',

  // story-data/hacking.js: intercept
  'capture: eth0': 'capture: eth0',
  'capture: eth0, relay side': 'capture: eth0, strana relé',
  'capture: nothing of interest.': 'capture: nic zajímavého.',

  // story-data/hacking.js: messages ({0}, {1}: the codes or names the player typed)
  'scanning ...': 'skenuji ...',
  'capturing ...': 'zachytávám ...',
  'dump: no files known yet. try scan.': 'dump: zatím žádné známé soubory. zkus scan.',
  'usage: dump <file>': 'použití: dump <file>',
  'dump: {0}: no such file': 'dump: {0}: takový soubor není',
  'dump: {0}: encrypted. use decrypt {1}': 'dump: {0}: šifrováno. použij decrypt {1}',
  'dump: {0}: data corrupted': 'dump: {0}: data poškozena',
  'usage: decrypt <id>': 'použití: decrypt <id>',
  'decrypt: nothing is locked right now.': 'decrypt: teď není nic zamčené.',
  'decrypt: {0}: no such node': 'decrypt: {0}: takový uzel není',
  'decrypt: {0} is not encrypted': 'decrypt: {0} není šifrovaný',
  'decrypt: {0} is not encrypted. use dump {1}': 'decrypt: {0} není šifrovaný. použij dump {1}',
  'decrypt: {0} is already decrypted': 'decrypt: {0} už je dešifrovaný',
  'decrypt: {0}: data corrupted, cannot recover': 'decrypt: {0}: data poškozena, nejde obnovit',
  'decrypt: another job is running': 'decrypt: běží jiná úloha',
  'decrypt: interrupted': 'decrypt: přerušeno',
  'decrypt: {0} was overwritten by the trace': 'decrypt: {0} přepsalo trasování',
  'usage: connect <id> <id>': 'použití: connect <id> <id>',
  'connect: {0}: no such node': 'connect: {0}: takový uzel není',
  'connect: pick two different nodes': 'connect: vyber dva různé uzly',
  'connect: {0} is not readable yet': 'connect: {0} zatím nejde přečíst',
  'connect: {0}: data corrupted': 'connect: {0}: data poškozena',
  'connect: no relation between {0} and {1}': 'connect: mezi {0} a {1} souvislost není',
  'connect: {0} and {1} are already linked': 'connect: {0} a {1} už jsou spojené',
  'no active link yet.': 'zatím žádné aktivní spojení.',
  'another job is running.': 'běží jiná úloha.',

  // hacking-commands.js: results
  'no new nodes.': 'žádné nové uzly.',
  'new nodes: {n}': 'nové uzly: {n}',
  'read with: {commands}': 'přečteš: {commands}',
  'dump <file> or decrypt <id>': 'dump <file> nebo decrypt <id>',
  'captured: nothing of interest.': 'zachyceno: nic zajímavého.',
  'captured: {code}  {title}': 'zachyceno: {code}  {title}',
  '[evidence] {code}  {title}': '[důkaz] {code}  {title}',
  'decrypting {code}: {title} ({secs} s)': 'dešifruji {code}: {title} ({secs} s)',
  '[ok] decrypted: {title}': '[ok] dešifrováno: {title}',
  'readable: {codes}': 'čitelné: {codes}',
  'intel: {title}': 'zpravodajství: {title}',

  // story-data/hacking.js: the trace path (labels at most 7 characters, they are padded to a column)
  you: 'ty',
  'relay 1': 'relé 1',
  'relay 2': 'relé 2',
  'relay 3': 'relé 3',
  'relay 4': 'relé 4',
  target: 'cíl',
  '[REDACTED]': '[UTAJENO]',
};

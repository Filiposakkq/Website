// Czech text: sdb9 opens, the ghost script, the ending and the reveal (story-data/ghost.js, ghost.js,
// story-data/ending.js), the bad endings and the game-over panel (story-data/endings.js, endings.js) and TRACED
// (story-data/traced.js). CLAUDE'S DRAFT, for the owner to proofread (phase 10). Keys are the English text (see
// ../../i18n.js). Stay English on purpose: "hello, friend." and "bonsoir." (the voice clip), the erased list and the
// session table (file content and machine output, `log()`), `GHOST`, `GHOSTED`, `GAME OVER`, `ACCESS GRANTED`, and
// `I can see you.` (the output of the remote hand's English `echo`). The player's gender is unknown: "máš přečtený
// log" (the participle agrees with the object), never "přečetl jsi".

export default {
  // story-data/ghost.js: <???> comes back
  'read it before you run it.': 'přečti si ho, než ho spustíš.',
  'this channel is not on my list.': 'tenhle kanál na mém seznamu není.',
  'it is not on any list.': 'není na žádném seznamu.',
  'that was not me.': 'to jsem nebyl já.',

  // story-data/ghost.js: sdb9 opens
  'unlocking /dev/sdb9': 'odemykám /dev/sdb9',
  '/dev/sdb9: 2 files': '/dev/sdb9: 2 soubory',
  '*** watcher: session still active ***': '*** watcher: relace pořád aktivní ***',
  'close it.': 'zavři to.',
  'you do not know what is in there.': 'nevíš, co je uvnitř.',
  '[ALERT] watcher remote session still active (pts/1)': '[ALERT] vzdálená relace watchera pořád aktivní (pts/1)',
  '[ALERT] trace request ETA {clock}': '[ALERT] požadavek na trasování za {clock}',
  'he is still on the line.': 'pořád je na lince.',
  'he had a session here before you arrived.': 'měl tu relaci ještě před tebou.',
  'there is a script on sdb9. ghost.sh.': 'na sdb9 je skript. ghost.sh.',
  'run it.': 'spusť ho.',
  'NOW.': 'HNED.',

  // story-data/ghost.js: the script runs
  '[ghost] script started': '[ghost] skript spuštěn',
  '[ghost] checking active sessions...': '[ghost] kontroluji aktivní relace...',
  '[ghost] refreshing relay route': '[ghost] obnovuji trasu přes relé',
  '[ghost] closing trace request': '[ghost] uzavírám požadavek na trasování',
  'monitor: trace request closed': 'monitor: požadavek na trasování uzavřen',
  '=== TRACE REQUEST CLOSED ===': '=== POŽADAVEK NA TRASOVÁNÍ UZAVŘEN ===',
  '[ghost] closing remote session: pts/1': '[ghost] zavírám vzdálenou relaci: pts/1',
  'DIRECT CHANNEL // SESSION KEY VERIFIED': 'PŘÍMÝ KANÁL // KLÍČ RELACE OVĚŘEN',
  'i opened a private line. listen before he cuts it.': 'otevřel jsem soukromou linku. poslouchej, než ji přeruší.',
  'he is not trying to save you. he needs you to open it.': 'nesnaží se tě zachránit. potřebuje tě jen k tomu, aby se to otevřelo.',
  'when it opens, the list has your name too.': 'až se to otevře, bude na seznamu i tvoje jméno.',
  'wait. you do not understand what he-': 'počkej. ty nechápeš, co on-',
  'watcher: remote session closed': 'watcher: vzdálená relace uzavřena',
  '[ghost] peer address {ip} added to the local deny list': '[ghost] adresa protějšku {ip} přidána na místní černou listinu',
  '[ghost] guest session token invalidated': '[ghost] token relace hosta zneplatněn',
  '*** watcher disconnected ***': '*** watcher se odpojil ***',
  '[ghost] closing guest shell': '[ghost] zavírám shell hosta',
  '[ghost] done. you are a ghost.': '[ghost] hotovo. jsi duch.',

  // ghost.js: the panel and the ./ghost.sh prompt
  'FSOCIETY // CONTAINMENT ROUTINE': 'FSOCIETY // IZOLAČNÍ RUTINA',
  'LOCAL SESSION CLEANUP': 'ÚKLID MÍSTNÍ RELACE',
  'CLOSE TRACE REQUEST': 'ZAVŘÍT TRASOVÁNÍ',
  'END REMOTE SESSION': 'UKONČIT VZDÁLENOU RELACI',
  'REVOKE GUEST TOKEN': 'ZRUŠIT TOKEN HOSTA',
  'CLOSE LOCAL SHELL': 'ZAVŘÍT MÍSTNÍ SHELL',
  WAIT: 'ČEKÁ',
  ACTIVE: 'BĚŽÍ',
  DONE: 'HOTOVO',
  '[inspection] three cleanup actions; no key material requested.': '[kontrola] tři úklidové kroky; žádný klíč se nevyžaduje.',
  'run ghost.sh': 'spusť ghost.sh',
  'CONTAINMENT SCRIPT EXECUTED': 'IZOLAČNÍ SKRIPT SPUŠTĚN',
  'The cleanup script was launched from the branch prompt.': 'Úklidový skript byl spuštěn z výzvy větve.',
  'The cleanup script was launched from the terminal.': 'Úklidový skript byl spuštěn z terminálu.',

  // story-data/ending.js: the first voice
  'it worked.': 'vyšlo to.',
  'the trace is quiet. the watcher is gone.': 'trasování utichlo. watcher je pryč.',
  'but look at the list.': 'ale podívej se na ten seznam.',
  '4097. that is you.': '4097. to jsi ty.',
  'that is how they find people.': 'takhle hledají lidi.',
  'ghost.sh took you off it. for now.': 'ghost.sh tě z něj smazal. zatím.',
  'you chose the voice that warned you about the abort command.': 'tvoje volba padla na hlas, který tě varoval před příkazem abort.',
  'you read the log. you cut my connection before the cleanup.': 'log máš přečtený. moje spojení padlo ještě před úklidem.',
  'you chose the watcher. his channel stayed open until the script closed it.': 'tvoje volba padla na watchera. jeho kanál zůstal otevřený, dokud ho skript nezavřel.',
  'you checked the relay. you read the script. then you ran it.': 'relé máš ověřené. skript přečtený. a pak spuštěný.',
  'you trusted the relay. the trace is closed, but the script was never verified.': 'relé dostalo tvou důvěru. trasování je zavřené, ale skript nikdo neověřil.',
  'you read his session log. pts/1 was isolated before the cleanup.': 'jeho záznam relace máš přečtený. pts/1 skončil v izolaci ještě před úklidem.',
  'the script closed the session. you left the watcher channel open until then.': 'skript relaci zavřel. kanál watchera do té doby zůstal otevřený.',

  // story-data/ending.js: the watcher tries to get back in, <???> closes the level
  '[watcher] reconnect: handshake started': '[watcher] nové připojení: handshake zahájen',
  'let me back in. he is not what-': 'pusť mě zpátky. on není to, za co-',
  'establishing secure line': 'navazuji zabezpečenou linku',
  'secure line established // agency channel': 'zabezpečená linka navázána // kanál agentury',
  '[watcher] reconnect: BLOCKED // peer sealed': '[watcher] nové připojení: ZABLOKOVÁNO // protějšek zapečetěn',
  'i did not do that.': 'to jsem neudělal já.',
  'that door is closed.': 'ty dveře jsou zavřené.',
  'sleep. we will call when it is time.': 'spi. ozveme se, až přijde čas.',

  // story-data/ending.js: the reveal
  'you came here looking for a name.': 'hledáš tu jméno.',
  'names are how they keep track of us.': 'podle jmen nás hlídají.',
  'but you already know the one they gave me-': 'ale to, které dali mně, už znáš-',
  'hello, friend.': 'hello, friend.',
  'bonsoir.': 'bonsoir.',
  'this time you can see who is talking.': 'tentokrát vidíš, kdo mluví.',
  'i threw the watcher out of the session.': 'watchera jsem z relace vyhodil.',
  'he will find a way back. he always does.': 'najde si cestu zpátky. vždycky si ji najde.',
  '=== LEVEL 01 COMPLETE ===': '=== LEVEL 01 DOKONČEN ===',
  'sdb9: access granted for this session': 'sdb9: přístup udělen pro tuto relaci',
  '[ALERT] watcher connection: retry attempt detected': '[ALERT] spojení watchera: zjištěn nový pokus',
  '// you are a ghost. this is where the signal ends.': '// jsi duch. tady signál končí.',

  // story-data/endings.js and endings.js: the shutdown
  'REMOTE SESSION CLOSED': 'VZDÁLENÁ RELACE UZAVŘENA',
  'LOCAL DISPLAY // POWER DOWN': 'MÍSTNÍ DISPLEJ // VYPÍNÁNÍ',
  CLOSING: 'UZAVÍRÁNÍ',
  SESSION: 'RELACE',
  'FLUSHING LOCAL STATE': 'VYPRAZDŇUJI MÍSTNÍ STAV',
  'ACTIVE SESSION DETACHED': 'AKTIVNÍ RELACE ODPOJENA',
  'CLOSING REMOTE CHANNEL': 'ZAVÍRÁM VZDÁLENÝ KANÁL',
  'TRACE HANDLE RELEASED': 'TRASOVÁNÍ UVOLNĚNO',
  'CLEARING DISPLAY BUFFER': 'MAŽU PAMĚŤ DISPLEJE',
  'LOCAL CONSOLE SUSPENDED': 'MÍSTNÍ KONZOLE POZASTAVENA',
  'DISPLAY POWER CUT': 'NAPÁJENÍ DISPLEJE ODPOJENO',
  'LOCAL CONSOLE DISCONNECTED': 'MÍSTNÍ KONZOLE ODPOJENA',
  'POWERING DOWN DISPLAY...': 'VYPÍNÁM DISPLEJ...',
  'DEVELOPER SHUTDOWN TEST': 'VÝVOJÁŘSKÝ TEST VYPNUTÍ',

  // story-data/endings.js: the game-over panels. A title is one key of two lines ('LOCKED\nOUT'), see endings.js.
  // ('FSOCIETY00 // EMERGENCY SHUTDOWN' is in ui.js.)
  'LOCKED\nOUT': 'PŘÍSTUP\nZABLOKOVÁN',
  'SESSION\nCOMPROMISED': 'RELACE\nNARUŠENA',
  'SESSION\nTERMINATED': 'RELACE\nUKONČENA',
  'FSOCIETY00 // GAME OVER': 'FSOCIETY00 // GAME OVER',
  'THREE WRONG KEYS. SDB9 SEALED ITSELF.': 'TŘI ŠPATNÉ KLÍČE. SDB9 SE ZAPEČETIL.',
  'THE WATCHER CLOSED YOUR SHELL.': 'WATCHER ZAVŘEL TVŮJ SHELL.',
  'REMOTE SESSION CLOSED /// LOCAL DISPLAY OFFLINE': 'VZDÁLENÁ RELACE UZAVŘENA /// MÍSTNÍ DISPLEJ ODPOJEN',

  // endings.js: the run's stats on the panel ('ROUTE' is in board.js)
  'TRUSTED UNKNOWN': 'DŮVĚRA: UNKNOWN',
  'TRUSTED WATCHER': 'DŮVĚRA: WATCHER',
  UNDECIDED: 'NEROZHODNUTO',
  'EVIDENCE READ': 'PŘEČTENÉ DŮKAZY',
  'EVIDENCE LOST': 'ZTRACENÉ DŮKAZY',
  'HINTS USED': 'NÁPOVĚDY',
  'TIME SURVIVED': 'DOBA PŘEŽITÍ',

  // story-data/endings.js: the watcher's takeover (abort on his route)
  'REMOTE OPERATOR // SESSION CONTROL': 'VZDÁLENÝ OPERÁTOR // ŘÍZENÍ RELACE',
  ACCESS: 'PŘÍSTUP',
  REVOKED: 'ODEBRÁN',
  'REMOTE CONSOLE // OPERATOR VERIFIED': 'VZDÁLENÁ KONZOLE // OPERÁTOR OVĚŘEN',
  'GUEST SHELL // ACCESS REVOKED': 'SHELL HOSTA // PŘÍSTUP ODEBRÁN',
  'TRACE REQUEST // EVENT LOGGED': 'TRASOVÁNÍ // UDÁLOST ZAZNAMENÁNA',
  'SESSION CHANNEL // CLOSED': 'KANÁL RELACE // UZAVŘEN',
  '[WATCHER] your shell has been closed.': '[WATCHER] tvůj shell je zavřený.',
  '[WATCHER] you should have stayed out.': '[WATCHER] lepší bylo zůstat venku.',

  // story-data/traced.js: TRACED (every place and address is fiction or redacted)
  '> CONNECTION SOURCE IDENTIFIED': '> ZDROJ SPOJENÍ IDENTIFIKOVÁN',
  '> TRIANGULATING...': '> TRIANGULACE...',
  '  LOCATION: ██████████, ██': '  POLOHA: ██████████, ██',
  '  IP: 203.0.113.███ → [YOUR NODE]': '  IP: 203.0.113.███ → [TVŮJ UZEL]',
  '  COORDINATES LOCKED': '  SOUŘADNICE ZAMČENY',
  '> INITIATING REMOTE TAKEOVER...': '> ZAHAJUJI VZDÁLENÉ PŘEVZETÍ...',
  '[System control transferred to remote host]': '[Řízení systému předáno vzdálenému hostiteli]',
  '[Keylogger deployed — PID 6667]': '[Keylogger nasazen — PID 6667]',
  '[Filesystem mounted read-only]': '[Souborový systém připojen jen pro čtení]',
  '[Session recorded to /dev/null]': '[Relace nahrána do /dev/null]',
  'I can see you.': 'I can see you.',
  "> you don't type this.": '> tohle nepíšeš ty.',
  '> ACCESS GRANTED': '> ACCESS GRANTED',
  'CONNECTION SEVERED BY REMOTE HOST.': 'SPOJENÍ PŘERUŠENO VZDÁLENÝM HOSTITELEM.',
  '[input locked // remote host has control]': '[vstup zamčen // řízení má vzdálený hostitel]',
  'YOU WERE\nTRACED': 'NAŠLI\nTĚ',
  'THEY FOUND YOU.': 'UŽ VĚDÍ, KDE TĚ HLEDAT.',
};

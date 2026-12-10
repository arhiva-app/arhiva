/* Arhiva — Android omotač (Capacitor). Učitava se SAMO u Android aplikaciji, posle capacitor.js.
   Web Arhiva se ne menja: ovde se samo zamenjuje ono što WebView ne ume:
   1) <a download> (rezervna kopija, „Sačuvaj na telefon“) → Android „Sačuvaj kao“ (bira mesto i ime; dodatak SacuvajKao
      u novom APK-u); stariji APK bez dodatka → fajl u Documents/Arhiva
   2) navigator.share sa fajlovima → Android „Podeli“
   3) service worker se ne registruje (aplikacija je već na telefonu)
   4) dugme Nazad na telefonu → isto kao u Chrome-u (istorija Arhive); „Izađi“ zatvara aplikaciju
   5) trake telefona (gore i dole) u boji pozadine teme (dodatak Trake u novom APK-u; stariji APK: bez promene)
   6) zaključavanje (dodatak Zakljucavanje u novom APK-u; logika je u Arhivi, blok ZAKLJUČAVANJE)
   v194: „Sačuvaj kao“ ide redom (više fajlova jedan za drugim)
   7) v196 prečice (dodatak Precica u novom APK-u; logika je u Arhivi, blok PREČICA)
   8) v199 obaveštenja za rokove (dodatak LocalNotifications; logika je u Arhivi, blok OBAVEŠTENJA)
   9) v203 Google Drive: dozvola drive.file (dodatak GoogleDrive u novom APK-u; slanje je u Arhivi, blok GOOGLE DRIVE)
   10) v214 vidžet na početnom ekranu (dodatak Vidzet u novom APK-u; logika je u Arhivi, blok VIDŽET)
   11) v252 Podeli → Arhiva (dodatak Primanje u novom APK-u; logika je u Arhivi, blok PRIJEM)
   12) v272 praćene fascikle (dodatak Fascikle; blok FASCIKLE u Arhivi)
   13) v315 skener dokumenata (dodatak Skener; skScan u Arhivi)
   14) v316 tekst iz slike (dodatak Tekst; blok TEKST IZ SLIKE u Arhivi)
   15) v339 tip mreže za „Drive samo preko Wi-Fi“ (dodatak Network)
   16) v415 AI ključ: otvori AI Studio, nalepi ključ (dodatak Spoljno) */
(function(){
  var C = window.Capacitor;
  if(!(C && C.isNativePlatform && C.isNativePlatform())) return;
  var reg = (window.capacitorExports && capacitorExports.registerPlugin) || C.registerPlugin;
  var Filesystem = reg('Filesystem'), Share = reg('Share'), App = reg('App'), SacuvajKao = reg('SacuvajKao');
  var imaSacuvajKao = !!(C.isPluginAvailable && C.isPluginAvailable('SacuvajKao'));
  window.ARHIVA_NATIVE = true;

  /* 5) Arhiva zove ARHIVA_TRAKE(boja pozadine) iz applyTheme — pri pokretanju i pri promeni teme */
  if(C.isPluginAvailable && C.isPluginAvailable('Trake')){
    var Trake = reg('Trake');
    window.ARHIVA_TRAKE = function(boja, gore){ try{ Trake.boja({ boja: boja, gore: gore || boja }).catch(function(){}); }catch(e){} };   /* v237: gore = gornja traka (stariji APK je zanemari) */
    /* v333 (B2): visina dugmića telefona (donja traka je providna) → --sab; APK je upisuje i sam posle učitavanja, ovo je
       za slučaj da je upis stigao pre stranice. Stariji APK nema „dno“ → greška se zanemari (traka puna kao do sada). */
    try{ Trake.dno().then(function(r){ if(r && r.dp >= 0) document.documentElement.style.setProperty('--sab', r.dp + 'px'); }).catch(function(){}); }catch(e){}
  }

  /* 6) zaključavanje: dok Arhiva ne nacrta svoj ekran, ništa se ne vidi (klasa lk-boot) */
  if(C.isPluginAvailable && C.isPluginAvailable('Zakljucavanje')){
    var Zak = reg('Zakljucavanje');
    try{ var lc = JSON.parse(localStorage.getItem('galerija:lock') || 'null'); if(lc && (lc.mode === 'pin' || lc.mode === 'pat')) document.documentElement.classList.add('lk-boot'); }catch(e){}
    var vis = function(stanje, fn){ document.addEventListener('visibilitychange', function(){ if(document.visibilityState === stanje) fn(); }); };
    window.ARHIVA_ZAKLJ = {
      stanje: function(){ return Zak.stanje(); },
      biometrija: function(o){ return Zak.biometrija(o); },
      potvrdiTelefonom: function(o){ return Zak.potvrdiTelefonom(o); },
      ekran: function(){ return Zak.ekran(); },
      naGasenje: function(fn){ try{ Zak.addListener('ekranUgasen', fn); }catch(e){ console.error('arhiva-native lock', e); } },
      naPovratak: function(fn){ try{ App.addListener('resume', fn); }catch(e){} vis('visible', fn); },
      naOdlasku: function(fn){ try{ App.addListener('pause', fn); }catch(e){} vis('hidden', fn); }
    };
  }

  /* 7) prečice: prava prečica sa sličicom, poslednji dokumenti na ikonici, otvaranje stavke iz prečice */
  if(C.isPluginAvailable && C.isPluginAvailable('Precica')){
    var Pr = reg('Precica');
    window.ARHIVA_PRECICA = {
      podrzano: function(){ return Pr.podrzano(); },
      napravi: function(o){ return Pr.napravi(o); },
      prikvacena: function(id, album){ return Pr.prikvacena({ id: id, album: !!album }); },   /* v411: album */   /* v197; stariji APK: greška → Arhiva ne proverava */
      dozvole: function(){ return Pr.dozvole(); },
      poslednji: function(lista){ try{ return Pr.poslednji({ lista: lista }).catch(function(e){ console.error('arhiva-native poslednji', e); }); }catch(e){ return Promise.resolve(); } },
      cekaj: function(){ return Pr.cekaj(); },
      prikvacene: function(){ return Pr.prikvacene(); },   /* v410: stariji APK — greška, Arhiva ne usklađuje */
      uskladi: function(o){ return Pr.uskladi(o); },
      /* v413: kamera (pre „Slikaj“) i mirovanje neaktivne aplikacije; stariji APK — greška, Arhiva radi kao pre */
      stanjeKamere: function(){ return Pr.checkPermissions().then(function(r){ return (r && r.kamera) || 'prompt'; }); },
      dozvolaKamere: function(){ return Pr.dozvolaKamere(); },
      mirovanje: function(){ return Pr.mirovanje().then(function(r){ return (r && r.stanje) || 'nema'; }); },
      mirovanjeIskljuci: function(){ return Pr.mirovanjeIskljuci().then(function(r){ return (r && r.stanje) || 'nema'; }); },
      naStavku: function(fn){ try{ Pr.addListener('stavka', fn); }catch(e){ console.error('arhiva-native stavka', e); } }
    };
  }

  /* 11) v252 Podeli → Arhiva: primljeni fajlovi (cekaj = spisak, deo = 1 MB base64, obrisi posle čuvanja) */
  if(C.isPluginAvailable && C.isPluginAvailable('Primanje')){
    var Pm = reg('Primanje');
    window.ARHIVA_PRIMI = {
      cekaj: function(){ return Pm.cekaj(); },
      deo: function(o){ return Pm.deo(o); },
      obrisi: function(){ return Pm.obrisi(); },
      naPrijem: function(fn){ try{ Pm.addListener('primljeno', fn); }catch(e){ console.error('arhiva-native primanje', e); } }
    };
  }

  /* 12) v272 praćene fascikle (dodatak Fascikle u novom APK-u; logika je u Arhivi, blok FASCIKLE) */
  if(C.isPluginAvailable && C.isPluginAvailable('Fascikle')){
    var Fk = reg('Fascikle');
    window.ARHIVA_FASCIKLE = {
      izaberi: function(o){ return Fk.izaberi(o || {}); },
      proveri: function(o){ return Fk.proveri(o); },
      novi: function(o){ return Fk.novi(o); },
      deo: function(o){ return Fk.deo(o); },
      obrisi: function(){ return Fk.obrisi(); },
      otpusti: function(o){ return Fk.otpusti(o); },
      lokacija: function(){ return Fk.dozvolaLokacije(); },   /* v286: ACCESS_MEDIA_LOCATION (APK probna-66+) */
      mesto: function(o){ return Fk.mesto(o); },   /* v287: naziv mesta iz koordinata (Geocoder, APK probna-67+) */
      stanjeLokacije: function(){ return Fk.checkPermissions().then(function(r){ return (r && r.lokacija) || 'prompt'; }); }   /* v290: ugrađeno u Capacitor */
    };
  }

  /* 13) v315 skener dokumenata (dodatak Skener u novom APK-u, Google ML Kit; logika je u Arhivi, skScan) */
  if(C.isPluginAvailable && C.isPluginAvailable('Skener')){
    var Sk = reg('Skener');
    window.ARHIVA_SKENER = {
      skeniraj: function(){ return Sk.skeniraj(); },
      deo: function(o){ return Sk.deo(o); },
      obrisi: function(){ return Sk.obrisi(); }
    };
  }

  /* 14) v316 tekst iz slike (dodatak Tekst u novom APK-u, Google ML Kit, na telefonu; logika je u Arhivi, blok TEKST IZ SLIKE).
     procitaj(blob): slika ide u keš (uKes, isti put kao „Sačuvaj kao“), telefon pročita tekst i obriše fajl → {tekst} | {neCita} */
  if(C.isPluginAvailable && C.isPluginAvailable('Tekst')){
    var Tk = reg('Tekst'), tkN = 0;
    window.ARHIVA_TEKST = {
      pripremi: function(){ return Tk.pripremi(); },
      procitaj: async function(blob){
        var putanja = 'ocr/' + Date.now() + '_' + (++tkN) + '.img';
        await uKes(blob, putanja);
        return await Tk.procitaj({ putanja: putanja });
      }
    };
  }

  /* 16) v415 AI ključ: otvori Google AI Studio u pregledaču telefona, pročitaj ključ iz privremene memorije na dodir „Nalepi ključ“ */
  if(C.isPluginAvailable && C.isPluginAvailable('Spoljno')){
    var Sp = reg('Spoljno');
    window.ARHIVA_SPOLJNO = {
      otvori: function(url){ return Sp.otvori({ url: url }); },
      nalepi: function(){ return Sp.nalepi().then(function(r){ return (r && r.tekst) || ''; }); }
    };
  }

  /* 8) v199 obaveštenja za rokove (dodatak LocalNotifications u novom APK-u; logika je u Arhivi, blok OBAVEŠTENJA) */
  if(C.isPluginAvailable && C.isPluginAvailable('LocalNotifications')){
    var LN = reg('LocalNotifications');
    var disp = function(r){ return (r && r.display) || 'denied'; };
    window.ARHIVA_OBAV = {
      dozvola: function(){ return LN.checkPermissions().then(disp); },
      trazi: function(){ return LN.requestPermissions().then(disp); },
      kanal: function(o){ return LN.createChannel(o); },
      zakazi: function(list){ return LN.schedule({ notifications: list }); },
      otkazi: function(ids){ return ids && ids.length ? LN.cancel({ notifications: ids.map(function(i){ return { id: i }; }) }) : Promise.resolve(); },
      naDodir: function(fn){ try{ LN.addListener('localNotificationActionPerformed', function(e){ fn((e && e.notification && e.notification.extra) || {}); }); }catch(e){ console.error('arhiva-native obav', e); } }
    };
  }

  /* 9) v203 Google Drive: dozvola({interaktivno, izbor, nalog}) → {ok, token} | {ok:false, razlog:'potrebna'|'otkazano'|'greska'}; prekini({nalog}) */
  if(C.isPluginAvailable && C.isPluginAvailable('GoogleDrive')){
    var GD = reg('GoogleDrive');
    window.ARHIVA_DRIVE = {
      dozvola: function(o){ return GD.dozvola(o || {}); },
      prekini: function(o){ return GD.prekini(o || {}); }
    };
  }

  /* 15) v339 mreža (zvanični dodatak @capacitor/network): tip() → 'wifi' | 'cellular' | 'none' | 'unknown'; slusaj(fn) na promenu.
     Stariji APK bez dodatka → ARHIVA_MREZA ne postoji (Arhiva tada ne zna tip i šalje kao ranije). */
  if(C.isPluginAvailable && C.isPluginAvailable('Network')){
    var Mr = reg('Network');
    window.ARHIVA_MREZA = {
      tip: function(){ return Mr.getStatus().then(function(s){ return (s && s.connectionType) || 'unknown'; }); },
      slusaj: function(fn){ try{ Mr.addListener('networkStatusChange', function(s){ fn((s && s.connectionType) || 'unknown'); }); }catch(e){} }
    };
  }

  /* 4) Nazad: dok Arhiva ima istoriju (otvoren list, album, potvrda izlaska) ide nazad kroz nju; na kraju izlazi.
     Ekran zaključavanja ima prednost: Otkaži / ništa / izlaz kad je Arhiva zaključana */
  try{
    App.addListener('backButton', function(e){
      var lk = window.ARHIVA_LK_NAZAD ? window.ARHIVA_LK_NAZAD() : false;
      if(lk === 'izlaz'){ App.exitApp(); return; }
      if(lk) return;
      if(window.ARHIVA_VZ_NAZAD && window.ARHIVA_VZ_NAZAD()) return;   /* v219: nazad u prozor vidžeta — Arhiva prvo ode */
      if(e && e.canGoBack) history.back(); else App.exitApp();
    });
  }catch(e){ console.error('arhiva-native back', e); }
  window.close = function(){ try{ App.exitApp(); }catch(e){} };

  if(navigator.serviceWorker){
    try{ Object.defineProperty(navigator.serviceWorker, 'register', { value: function(){ return Promise.resolve(); }, configurable: true }); }catch(e){}
  }

  function b64(blob){
    return new Promise(function(res, rej){
      var r = new FileReader();
      r.onload = function(){ var s = String(r.result); res(s.slice(s.indexOf(',') + 1)); };
      r.onerror = function(){ rej(r.error); };
      r.readAsDataURL(blob);
    });
  }
  function safe(n){ return String(n || 'fajl').replace(/[\\\/:*?"<>|\u0000-\u001f]+/g, '_').trim().slice(0, 150) || 'fajl'; }
  /* v327: jezik kao u Arhivi — srpski, nemački (rečnik ispod), ostalo engleski */
  var DE = { 'Preparing to save…':'Wird zum Speichern vorbereitet…', 'Writing backup…':'Sicherung wird geschrieben…', 'Not saved.':'Nicht gespeichert.', 'Preparing to share…':'Wird zum Teilen vorbereitet…' };
  function lng(){ try{ return localStorage.getItem('galerija:lang') || 'sr'; }catch(e){ return 'sr'; } }
  var ES = { 'Preparing to save…':'Preparando para guardar…', 'Writing backup…':'Escribiendo la copia…', 'Not saved.':'No guardado.', 'Preparing to share…':'Preparando para compartir…' };
  var FR = { 'Preparing to save…':'Préparation de l’enregistrement…', 'Writing backup…':'Écriture de la sauvegarde…', 'Not saved.':'Non enregistré.', 'Preparing to share…':'Préparation du partage…' };
  var IT = { 'Preparing to save…':'Preparazione al salvataggio…', 'Writing backup…':'Scrittura del backup…', 'Not saved.':'Non salvato.', 'Preparing to share…':'Preparazione alla condivisione…' };
  var HR = { 'Preparing to save…':'Pripremam spremanje…', 'Writing backup…':'Zapisujem sigurnosnu kopiju…', 'Not saved.':'Nije spremljeno.', 'Preparing to share…':'Pripremam dijeljenje…' };
  function tx2(sr, eng){ var l = lng(), d = l === 'de' ? DE : l === 'es' ? ES : l === 'fr' ? FR : l === 'it' ? IT : l === 'hr' ? HR : null; return l === 'sr' ? sr : (d && d[eng]) ? d[eng] : eng; }
  function say(sr, eng){ var m = tx2(sr, eng); if(typeof window.toast === 'function') window.toast(m); }

  /* 1a) „Sačuvaj kao“: fajl u keš po delovima (veliki ZIP ne ide odjednom kroz most), pa Android pita gde i kako da se zove.
     Vraća {ime} ili {otkazano:true}. Arhiva ga zove za rezervnu kopiju (window.ARHIVA_SACUVAJ_KAO). */
  var DEO = 3 * 1024 * 1024;   /* deljivo sa 3: svaki deo je ceo base64 */
  /* v194: Android otvara samo jedan „Sačuvaj kao“ odjednom — zahtevi idu u red, sledeći kad se prethodni završi */
  var red = Promise.resolve();
  function sacuvajKao(blob, name, mime){
    var p = red.then(function(){ return sacuvajKaoJedan(blob, name, mime); });
    red = p.catch(function(){});
    return p;
  }
  /* v262: upis u keš deo po deo — zajedničko za „Sačuvaj kao“ i deljenje (video od više MB odjednom kroz most nije prolazio).
     v264: dok telefon upisuje deo, sledeći se već priprema (brže); napredak(bajtova) posle svakog dela. */
  /* v266: brz put — nov APK ubacuje window.arhivaBajtovi (BajtoviPlugin, androidx.webkit addWebMessageListener):
     delovi idu kao čisti bajtovi (ArrayBuffer), bez base64. Stari APK ili telefon bez podrške → stari put ispod.
     Jedan prenos u isto vreme (red); odgovor na svaku poruku pre sledeće; bez odgovora 30 s → greška → stari put. */
  var BAJT_DEO = 4 * 1024 * 1024, bajtOk = !!(window.arhivaBajtovi && typeof window.arhivaBajtovi.postMessage === 'function');
  var bajtRed = Promise.resolve(), bajtCeka = null;
  if(bajtOk) window.arhivaBajtovi.onmessage = function(e){
    var c = bajtCeka; bajtCeka = null; if(!c) return;
    clearTimeout(c.t);
    var d; try{ d = JSON.parse(e.data); }catch(x){ d = { k: 'greska', poruka: String(e.data) }; }
    if(d.k === 'greska') c.rej(new Error('Bajtovi: ' + d.poruka)); else c.res(d);
  };
  function bajtPosalji(m){
    return new Promise(function(res, rej){
      bajtCeka = { res: res, rej: rej, t: setTimeout(function(){ bajtCeka = null; rej(new Error('Bajtovi: nema odgovora')); }, 30000) };
      window.arhivaBajtovi.postMessage(m);
    });
  }
  function uKesBajtovi(blob, putanja, napredak){
    var p = bajtRed.then(async function(){
      await bajtPosalji(JSON.stringify({ k: 'pocni', putanja: putanja }));
      var n = Math.ceil(blob.size / BAJT_DEO);
      var sledeci = n ? blob.slice(0, BAJT_DEO).arrayBuffer() : null;
      for(var i = 0; i < n; i++){
        var ab = await sledeci;
        if(i + 1 < n) sledeci = blob.slice((i + 1) * BAJT_DEO, (i + 2) * BAJT_DEO).arrayBuffer();   /* sledeći se čita dok telefon upisuje */
        await bajtPosalji(ab);
        if(napredak) napredak(Math.min(blob.size, (i + 1) * BAJT_DEO));
      }
      var d = await bajtPosalji(JSON.stringify({ k: 'kraj' }));
      return { uri: d.uri };
    });
    bajtRed = p.catch(function(){});
    return p;
  }
  async function uKes(blob, putanja, napredak){
    if(bajtOk){
      try{ return await uKesBajtovi(blob, putanja, napredak); }
      catch(e){ console.warn('brz prenos nije uspeo, stari put', e); bajtOk = false; if(napredak) napredak(0); }
    }
    return await uKesTekst(blob, putanja, napredak);
  }
  async function uKesTekst(blob, putanja, napredak){
    var r, n = Math.max(1, Math.ceil(blob.size / DEO));
    var sledeci = b64(blob.slice(0, DEO));
    for(var i = 0; i < n; i++){
      var data = await sledeci;
      if(i + 1 < n) sledeci = b64(blob.slice((i + 1) * DEO, (i + 2) * DEO));
      if(i === 0) r = await Filesystem.writeFile({ path: putanja, data: data, directory: 'CACHE', recursive: true });
      else await Filesystem.appendFile({ path: putanja, data: data, directory: 'CACHE' });
      if(napredak) napredak(Math.min(blob.size, (i + 1) * DEO));
    }
    return r;
  }
  /* v264 (Zoran): rad koji traje (više od jednog dela) se vidi — obaveštenje sa kružićem, procentom i trakom dok traje */
  function radPocni(sr, eng, ukupno){
    if(ukupno <= DEO || typeof window.toastPersist !== 'function') return null;
    var tx = tx2(sr, eng);
    var f = function(gotovo){ window.toastPersist(tx + ' ' + Math.floor(gotovo / ukupno * 100) + '%', { n: gotovo, total: ukupno }); };
    f(0); return f;
  }
  function radKraj(f){ if(f && typeof window.toastHide === 'function') window.toastHide(); }
  async function sacuvajKaoJedan(blob, name, mime){
    var fn = safe(name), putanja = 'izvoz/' + Date.now() + '/' + fn;
    var rad = radPocni('Pripremam za čuvanje…', 'Preparing to save…', blob.size);
    try{ await uKes(blob, putanja, rad); } finally { radKraj(rad); }
    return await SacuvajKao.sacuvaj({ putanja: putanja, ime: fn, mime: mime || blob.type || 'application/octet-stream' });
  }
  if(imaSacuvajKao) window.ARHIVA_SACUVAJ_KAO = sacuvajKao;
  /* v293: fascikla za rezervnu kopiju (nov APK: SacuvajKao.izaberiFasciklu/uFasciklu). Stari APK nema metode → nema ni objekta,
     pa Arhiva ne nudi fasciklu (telefon pita svaki put). Probna provera je asinhrona; Arhiva osveži ekran ako je otvoren. */
  if(imaSacuvajKao) SacuvajKao.proveriFasciklu({ uri: '' }).then(function(){
    window.ARHIVA_KOPIJA_FASCIKLA = {
      izaberi: function(){ return SacuvajKao.izaberiFasciklu(); },
      proveri: function(uri){ return SacuvajKao.proveriFasciklu({ uri: uri }).then(function(r){ return !!(r && r.ok); }); },
      otpusti: function(uri){ return SacuvajKao.otpustiFasciklu({ uri: uri }); },
      upisi: function(blob, ime, uri, zadrzi){
        var p = red.then(async function(){
          var fn = safe(ime), putanja = 'izvoz/' + Date.now() + '/' + fn;
          var rad = radPocni('Upisujem kopiju…', 'Writing backup…', blob.size);
          try{ await uKes(blob, putanja, rad); } finally { radKraj(rad); }
          return await SacuvajKao.uFasciklu({ putanja: putanja, uri: uri, ime: fn, mime: blob.type || 'application/zip', zadrzi: zadrzi || 3 });
        });
        red = p.catch(function(){});
        return p;
      }
    };
  }).catch(function(){ /* stari APK */ });

  /* 1) preuzimanje → „Sačuvaj kao“ (ili Documents/Arhiva/<ime> u starijem APK-u) */
  async function saveDownload(href, name){
    try{
      var blob = await (await fetch(href)).blob();
      if(imaSacuvajKao){
        var r = await sacuvajKao(blob, name);
        if(r && r.otkazano) say('Nije sačuvano.', 'Not saved.');
        else say('Sačuvano: ' + (r && r.ime || safe(name)), 'Saved: ' + (r && r.ime || safe(name)));
        return;
      }
      var fn = safe(name);
      await Filesystem.writeFile({ path: 'Arhiva/' + fn, data: await b64(blob), directory: 'DOCUMENTS', recursive: true });
      say('Sačuvano: Documents/Arhiva/' + fn, 'Saved: Documents/Arhiva/' + fn);
    }catch(e){
      console.error('arhiva-native save', e);
      say('Čuvanje nije uspelo: ' + (e && e.message || e), 'Saving failed: ' + (e && e.message || e));
    }
  }
  var origClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function(){
    if(this.hasAttribute('download') && /^(blob:|data:)/.test(this.href || '')){
      saveDownload(this.href, this.getAttribute('download') || 'fajl');
      return;
    }
    return origClick.call(this);
  };

  /* v268: kopije za deljenje (cacheDir/deljenje/<vreme>-<i>/) se ranije nisu brisale — svaki poslat video ostajao je u kešu.
     Briše se ono starije od 1 sata (aplikacija koja prima, npr. Viber, možda još čita skoriju kopiju); pri pokretanju i pre svakog deljenja.
     Zvanično: @capacitor/filesystem readdir (FileInfo.name, type) i rmdir({recursive:true}). */
  async function ocistiDeljenje(){
    try{
      var r = await Filesystem.readdir({ path: 'deljenje', directory: 'CACHE' });
      var granica = Date.now() - 3600 * 1000;
      for(var i = 0; i < (r.files || []).length; i++){
        var f = r.files[i], t = parseInt(String(f.name).split('-')[0], 10);
        if(f.type === 'directory' && t > 0 && t < granica) await Filesystem.rmdir({ path: 'deljenje/' + f.name, directory: 'CACHE', recursive: true });
      }
    }catch(e){ /* nema fascikle — nema šta da se briše */ }
  }
  setTimeout(ocistiDeljenje, 5000);
  /* 2) deljenje fajlova → Android „Podeli“ */
  navigator.canShare = function(d){ return !!(d && ((d.files && d.files.length) || d.text || d.url)); };
  navigator.share = async function(d){
    d = d || {};
    var uris = [];
    var list = d.files || [];
    await ocistiDeljenje();
    var ukupno = 0; for(var j = 0; j < list.length; j++) ukupno += list[j].size || 0;
    var rad = radPocni('Pripremam za deljenje…', 'Preparing to share…', ukupno), pre = 0;
    try{
      for(var i = 0; i < list.length; i++){
        var f = list[i];
        var r = await uKes(f, 'deljenje/' + Date.now() + '-' + i + '/' + safe(f.name), rad && function(g){ rad(pre + g); });
        pre += f.size || 0;
        uris.push(r.uri);
      }
    } finally { radKraj(rad); }
    try{
      var o = {};
      if(d.title) o.title = d.title;
      if(d.text) o.text = d.text;
      if(d.url) o.url = d.url;
      if(uris.length) o.files = uris;
      /* v324: vraća {activityType} = paket aplikacije koja je primila fajl (zvanični SharePlugin.java: EXTRA_CHOSEN_COMPONENT → getPackageName(), može biti „“) */
      return await Share.share(o);
    }catch(e){
      var m = String(e && e.message || e);
      if(/cancel/i.test(m)){ var a = new Error(m); a.name = 'AbortError'; throw a; }
      throw e;
    }
  };
  /* 10) v214 vidžet: postavi(podaci JSON), stanje() → {broj, moze}, naEkran() → {ok}; v218 prozor() */
  if(C.isPluginAvailable && C.isPluginAvailable('Vidzet')){
    var Vz = reg('Vidzet');
    window.ARHIVA_VIDZET = {
      postavi: function(podaci){ return Vz.postavi({ podaci: podaci }); },
      stanje: function(){ return Vz.stanje(); },
      naEkran: function(){ return Vz.naEkran(); },
      prozor: function(){ return Vz.prozor(); },   /* v218 (stariji APK) */
      skloni: function(){ return Vz.skloni(); }    /* v221: Arhiva u pozadinu (nazad sa prozora vidžeta) */
    };
  }

  /* 16) B1-1 (v387) fotografije kao galerija: nov APK ubacuje window.arhivaSlike (SlikePlugin). Android čita sliku odmah
     umanjenu (inSampleSize) i, pri uvećanju, samo vidljivi deo u punoj oštrini (BitmapRegionDecoder). Stari APK → nema
     ARHIVA_SLIKE → Arhiva radi kao v338. Jedan posao u isto vreme (red); odgovor: ArrayBuffer [4 B dužina][JSON][slika]. */
  if(window.arhivaSlike && typeof window.arhivaSlike.postMessage === 'function'){
    var SL = window.arhivaSlike, slRed = Promise.resolve(), slCeka = null, slId = 0;
    SL.onmessage = function(e){
      var c = slCeka; slCeka = null; if(!c) return;
      clearTimeout(c.t);
      if(typeof e.data === 'string'){
        var d; try{ d = JSON.parse(e.data); }catch(x){ d = { k: 'greska', poruka: e.data }; }
        if(d.k === 'nema'){ var n = new Error('nema'); n.nema = true; c.rej(n); } else c.rej(new Error('Slike: ' + d.poruka));
        return;
      }
      try{
        var dv = new DataView(e.data), L = dv.getUint32(0);
        var z = JSON.parse(new TextDecoder().decode(new Uint8Array(e.data, 4, L)));
        z.blob = new Blob([new Uint8Array(e.data, 4 + L)], { type: z.mime || 'image/jpeg' });
        c.res(z);
      }catch(x){ c.rej(x); }
    };
    var slCekaj = function(rok){
      return new Promise(function(res, rej){ slCeka = { res: res, rej: rej, t: setTimeout(function(){ slCeka = null; rej(new Error('Slike: nema odgovora')); }, rok) }; });
    };
    var slPosao = function(f){ var p = slRed.then(f); slRed = p.catch(function(){}); return p; };
    window.ARHIVA_SLIKE = {
      /* blob originala → {blob, w, h, ow, oh} (ow×oh = original, okrenut) */
      umanji: function(blob, kljuc, max){
        return slPosao(async function(){
          SL.postMessage(JSON.stringify({ k: 'pocni', kljuc: kljuc, n: blob.size }));
          for(var i = 0; i < blob.size; i += BAJT_DEO) SL.postMessage(await blob.slice(i, i + BAJT_DEO).arrayBuffer());
          var w = slCekaj(30000);
          SL.postMessage(JSON.stringify({ k: 'umanji', id: String(++slId), kljuc: kljuc, max: max }));
          return await w;
        });
      },
      /* deo okrenutog originala (x, y, w, h) kao slika sw×sh; greška .nema = original nije više u memoriji telefona */
      deo: function(kljuc, x, y, w, h, sw, sh){
        return slPosao(function(){
          var p = slCekaj(30000);
          SL.postMessage(JSON.stringify({ k: 'deo', id: String(++slId), kljuc: kljuc, x: x, y: y, w: w, h: h, sw: sw, sh: sh }));
          return p;
        });
      }
    };
  }

})();

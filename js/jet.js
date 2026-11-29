/* Preisträger-Abschnitt der JET-Seite (#preistraeger), gerendert aus
   data/jet.json (Feld "preistraeger", dieselbe Quelle wie das Band auf der
   Startseite, siehe renderJetBand() in js/aktuelles.js).

   Der Abschnitt bleibt versteckt (hidden), solange die Liste leer ist. Wie im
   Band gilt: eine gefüllte Liste wird erst ab dem Verleihungstag angezeigt
   (Tagesvergleich per ISO-String, Schlusstag inklusive).

   Zusätzlich schaltet das Skript die datumsabhängigen Blöcke der Seite um
   (data-jet="bewerbung" / "beendet", siehe Kommentar in
   jet/index.html): bis einschließlich "bewerbungsschluss" bleibt
   der Bewerbungsteil stehen, ab dem Tag danach wird er ausgeblendet und der
   Block "Die Bewerbungsphase ist beendet" eingeblendet. Umgeschaltet wird nur
   per hidden, Datum per textContent. Ebenso der Satz zur Preisverleihung
   (data-jet-verleihung="bevor" / "danach"): ab dem Tag nach "verleihung" in der
   Vergangenheitsform.

   Auch im Abschnitt Bewerbungen von /jet/: dort tauscht der Satz zur Jury-
   Bewertung (data-jet-bewertung="laufend" / "vorbei") nach demselben Prinzip.

   Felder je Preisträger: platz (1–3), name, ort, kurztext, text (ausführlich;
   Absätze durch Leerzeile getrennt), bild (lokaler Pfad unter /assets/,
   optional), bildAlt, bildrechte, link ({ text, url }, nur https, Knopf unter
   dem Eintrag). Auf oberster Ebene optional "nachbericht" ({ text, url }) am Ende
   des Abschnitts. Zusätzlich optional "gruppenbild" (neben
   "preistraeger"): bild, breite, hoehe, bildAlt, bildunterschrift, bildrechte;
   steht vor den Karten. Texte werden per textContent eingesetzt
   (kein innerHTML), Bilder nur von der eigenen Domain. */
(function () {
  var MEDAILLE = { 1: "🥇", 2: "🥈", 3: "🥉" };

  function heuteLokal() {
    var d = new Date();
    function z(n) { return (n < 10 ? "0" : "") + n; }
    return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate());
  }

  var MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli",
    "August", "September", "Oktober", "November", "Dezember"];

  function istTag(s) { return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s); }

  function datumLang(iso) {
    return parseInt(iso.slice(8, 10), 10) + ". " + MONATE[parseInt(iso.slice(5, 7), 10) - 1] + " " + iso.slice(0, 4);
  }

  // Bewerbungsteil gegen "Bewerbungsphase beendet" tauschen (nur hidden).
  function schalteBewerbung(j, heute, hatListe) {
    if (!istTag(j.bewerbungsschluss) || !istTag(j.verleihung)) return;
    if (heute <= j.bewerbungsschluss) return;
    var bewerbung = document.querySelector('[data-jet="bewerbung"]');
    var beendet = document.querySelector('[data-jet="beendet"]');
    if (!bewerbung || !beendet) return;
    var text = heute >= j.verleihung && hatListe ? "preistraeger"
      : heute > j.verleihung ? "verliehen" : "jury";
    var absaetze = beendet.querySelectorAll("[data-jet-text]");
    for (var i = 0; i < absaetze.length; i++) {
      absaetze[i].hidden = absaetze[i].getAttribute("data-jet-text") !== text;
    }
    bewerbung.hidden = true;
    beendet.hidden = false;
  }

  // Satz zur Preisverleihung (Abschnitt "Was könnt ihr gewinnen?"): Datum aus der
  // JSON, ab dem Tag nach der Verleihung Vergangenheitsform. Läuft unabhängig
  // vom Bewerbungsschluss.
  function schalteVerleihung(j, heute) {
    if (!istTag(j.verleihung)) return;
    var daten = document.querySelectorAll("[data-jet-datum]");
    for (var k = 0; k < daten.length; k++) daten[k].textContent = datumLang(j.verleihung);
    if (heute <= j.verleihung) return;
    var bevor = document.querySelector('[data-jet-verleihung="bevor"]');
    var danach = document.querySelector('[data-jet-verleihung="danach"]');
    if (!bevor || !danach) return;
    bevor.hidden = true;
    danach.hidden = false;
  }

  // Bewertungssatz im Abschnitt Bewerbungen auf /jet/ (data-jet-bewertung="laufend" / "vorbei").
  // Gleiche Bedingung wie in schalteBewerbung() für den Preisträger- bzw.
  // Verliehen-Text: ab dem Verleihungstag, sobald Preisträger eingetragen sind,
  // spätestens ab dem Tag danach.
  function schalteBewertung(j, heute, hatListe) {
    if (!istTag(j.verleihung)) return;
    if (!(hatListe && heute >= j.verleihung) && !(heute > j.verleihung)) return;
    var laufend = document.querySelectorAll('[data-jet-bewertung="laufend"]');
    var vorbei = document.querySelectorAll('[data-jet-bewertung="vorbei"]');   // mehrere Elemente möglich
    if (!laufend.length || !vorbei.length) return;
    for (var a = 0; a < laufend.length; a++) laufend[a].hidden = true;
    for (var b = 0; b < vorbei.length; b++) vorbei[b].hidden = false;
  }

  function lokalesBild(pfad) {
    return typeof pfad === "string" && /^\/assets\/[A-Za-z0-9_\-\/\.]+$/.test(pfad) && pfad.indexOf("..") < 0;
  }

  // Externer Link aus { text, url } (nur https) als Sekundärknopf, neuer Tab; sonst null.
  function linkKnopf(l) {
    if (!l || typeof l.url !== "string" || !/^https:\/\//.test(l.url) || typeof l.text !== "string" || l.text.trim() === "") return null;
    var p = el("p", "beitrag-quelle");
    var a = el("a", "btn btn-sekundaer", l.text);
    a.href = l.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    p.appendChild(a);
    return p;
  }

  function el(tag, klasse, text) {
    var e = document.createElement(tag);
    if (klasse) e.className = klasse;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  // Der Preisträger-Abschnitt existiert nur auf /jet/; die
  // datumsabhängigen Umschalter laufen auf jeder Seite, die dieses Skript lädt.
  var sec = document.getElementById("preistraeger");

  fetch("/data/jet.json")
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (j) {
      var roh = Array.isArray(j.preistraeger) ? j.preistraeger : [];
      var liste = roh.filter(function (e) {
        return e && typeof e.name === "string" && e.name.trim() !== "";
      }).sort(function (a, b) { return (a.platz || 99) - (b.platz || 99); });
      var heute = heuteLokal();
      schalteVerleihung(j, heute);
      schalteBewerbung(j, heute, liste.length > 0);
      schalteBewertung(j, heute, liste.length > 0);
      if (!sec || liste.length === 0 || heute < j.verleihung) return;

      var h = document.getElementById("preistraeger-titel");
      if (h) h.textContent = "Preisträger " + j.verleihung.slice(0, 4);

      // Gruppenbild (Feld "gruppenbild") vor den Karten. width/height halten den
      // Platz frei, bevor das Bild geladen ist (kein Layout-Sprung).
      var g = j.gruppenbild;
      if (g && lokalesBild(g.bild)) {
        var gruppe = el("figure", "content-bild content-bild--seite content-bild--gruppe");
        var foto = document.createElement("img");
        if (g.breite > 0 && g.hoehe > 0) { foto.width = g.breite; foto.height = g.hoehe; }
        foto.loading = "lazy";
        foto.alt = typeof g.bildAlt === "string" ? g.bildAlt : "";
        foto.src = g.bild;
        gruppe.appendChild(foto);
        var unterschrift = el("figcaption", null, g.bildunterschrift || "");
        if (g.bildrechte) {
          if (g.bildunterschrift) unterschrift.appendChild(document.createElement("br"));
          unterschrift.appendChild(document.createTextNode(g.bildrechte));
        }
        if (unterschrift.textContent) gruppe.appendChild(unterschrift);
        sec.appendChild(gruppe);
      }

      liste.forEach(function (e) {
        var art = el("article", "preistraeger__eintrag");
        var h3 = el("h3");
        if (MEDAILLE[e.platz]) {
          var med = el("span", null, MEDAILLE[e.platz]);
          med.setAttribute("aria-hidden", "true");
          h3.appendChild(med);
          h3.appendChild(document.createTextNode(" "));
        }
        h3.appendChild(document.createTextNode((e.platz ? e.platz + ". Platz: " : "") + e.name));
        art.appendChild(h3);
        if (e.ort) art.appendChild(el("p", "preistraeger__ort", e.ort));

        if (lokalesBild(e.bild)) {
          var fig = el("figure", "content-bild content-bild--seite");
          var img = document.createElement("img");
          img.src = e.bild;
          img.alt = typeof e.bildAlt === "string" ? e.bildAlt : "";
          img.loading = "lazy";
          fig.appendChild(img);
          if (e.bildrechte) fig.appendChild(el("figcaption", null, e.bildrechte));
          art.appendChild(fig);
        }

        var text = e.text || e.kurztext || "";
        text.split(/\n\s*\n/).forEach(function (absatz) {
          if (absatz.trim() !== "") art.appendChild(el("p", null, absatz.trim()));
        });
        var beitragLink = linkKnopf(e.link);
        if (beitragLink) art.appendChild(beitragLink);
        sec.appendChild(art);
      });
      var nachbericht = linkKnopf(j.nachbericht);
      if (nachbericht) {
        nachbericht.classList.add("jet-nachbericht");
        sec.appendChild(nachbericht);
      }
      if (location.hash !== "#preistraeger") { sec.hidden = false; return; }
      // Aufruf mit Anker (z. B. Fokus-Kachel): Der Abschnitt ist beim Laden noch
      // versteckt, der Sprung wird nachgeholt. Damit der Browser das nicht als
      // großen Layout-Sprung (CLS) zählt: erst nach dem Laden einblenden (sonst
      // springt er selbst im selben Schritt) und erst nach dem nächsten
      // gezeichneten Bild dorthin scrollen.
      function nachNaechstemBild(fn) {
        requestAnimationFrame(function () { requestAnimationFrame(fn); });
      }
      function einblendenUndSpringen() {
        setTimeout(function () {
          sec.hidden = false;
          nachNaechstemBild(function () { sec.scrollIntoView(); });
        }, 100);
      }
      if (document.readyState === "complete") einblendenUndSpringen();
      else window.addEventListener("load", einblendenUndSpringen);
    })
    .catch(function () {
      // Fallback: Abschnitt bleibt versteckt.
    });
})();

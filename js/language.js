// El idioma de la interfaz. Los textos están en js/idiomas/ (un archivo por idioma, con las mismas claves) y el código los
// pide por su clave: T("app.guardar") o T("app.escena", { numero: 3 }). Los nombres de los archivos y las claves quedan en castellano.
//
// Dentro de un texto, {nombre} se cambia por ese dato; {n|uno|varios} pone lo primero si n es 1 y lo segundo si no;
// {{ es una llave de verdad.
//
// El contenido (tablas, guías, patrones) no sale de acá: cada paquete dice su `idioma`, y una partida juega en el de los suyos.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  // En la «cajita» del navegador (localStorage), que se lee en el momento: los textos hacen falta antes de abrir la base de datos.
  // Va con guion porque lo que empieza con «narrador.» se muda a la base de datos (ver almacen.js).
  const CLAVE = "narrador-idioma";

  const L = {
    DISPONIBLES: [{ id: "es", texto: "Español" }, { id: "en", texto: "English" }],
    textos: {},   // idioma → { clave: texto }
    actual: "es",
    partida: "es",   // el de los paquetes de la partida abierta: con él se entiende lo que se escribe (lo fija la app)
  };

  const existe = (id) => L.DISPONIBLES.some((x) => x.id === id);

  // "en-US" → "en"; "" si la app no lo tiene.
  L.reconocer = function (codigo) {
    const id = String(codigo || "").trim().toLowerCase().split(/[-_]/)[0];
    return existe(id) ? id : "";
  };

  // El primero de los idiomas del navegador que la app tenga. Si no tiene ninguno, inglés.
  L.delNavegador = function (codigos) {
    for (const c of codigos || []) { const id = L.reconocer(c); if (id) return id; }
    return "en";
  };

  function guardado() {
    try { return L.reconocer(window.localStorage.getItem(CLAVE)); } catch (e) { return ""; /* sin almacenamiento */ }
  }

  // Lo llaman los archivos de js/idiomas/.
  L.agregar = function (id, textos) { L.textos[id] = Object.assign(L.textos[id] || {}, textos); };

  // Cambia el idioma mientras la página está abierta. Lo que ya se dibujó no cambia: la app recarga la página (ver L.guardar).
  L.usar = function (id) { if (existe(id)) L.actual = id; };

  // En qué idioma se juega la partida abierta (ver `partida`).
  L.jugar = function (id) { L.partida = existe(id) ? id : "es"; };

  // Lo recuerda para la próxima vez que se abra. Devuelve si se pudo.
  L.guardar = function (id) {
    if (!existe(id)) return false;
    try { window.localStorage.setItem(CLAVE, id); return true; } catch (e) { return false; }
  };

  function completar(texto, datos) {
    return texto.replace(/\{\{|\{(\w+)(?:\|([^|}]*)\|([^}]*))?\}/g, (todo, nombre, uno, varios) => {
      if (todo === "{{") return "{";
      const v = datos ? datos[nombre] : undefined;
      return uno === undefined ? String(v) : v === 1 ? uno : varios;
    });
  }

  // El texto de esa clave en un idioma. Si falta, en castellano; si tampoco está, la clave (las pruebas revisan que no falte ninguno).
  L.en = function (id, clave, datos) {
    const de = (x) => (L.textos[x] || {})[clave];
    const t = de(id) !== undefined ? de(id) : de("es");
    return t === undefined ? clave : completar(t, datos);
  };
  L.t = (clave, datos) => L.en(L.actual, clave, datos);

  // El mismo texto en todos los idiomas. Para reconocer algo que la app escribió en una partida cuando se usaba en otro.
  L.todos = (clave, datos) => L.DISPONIBLES.map((x) => L.en(x.id, clave, datos));

  // Un nombre o una frase entre las comillas de ese idioma.
  L.comillas = (texto) => L.t("idioma.comillas", { texto });

  // Cómo se escriben los decimales y las fechas cortas. `region`: undefined es la del navegador.
  L.decimal = (n) => (L.actual === "es" ? String(n).replace(".", ",") : String(n));
  L.region = () => (L.actual === "es" ? "es-AR" : undefined);

  // Pone los textos de lo que está escrito en el HTML: `data-t` (el contenido) y `data-t-title`, `data-t-placeholder`…
  // (ese atributo), cada uno con su clave.
  const ATRIBUTOS = ["title", "placeholder", "aria-label"];
  L.aplicar = function (raiz) {
    for (const el of raiz.querySelectorAll("[data-t]")) el.textContent = L.t(el.getAttribute("data-t"));
    for (const a of ATRIBUTOS) for (const el of raiz.querySelectorAll("[data-t-" + a + "]")) el.setAttribute(a, L.t(el.getAttribute("data-t-" + a)));
  };

  // `idiomaInicial` lo fija la página de pruebas, que no depende de cómo esté el navegador.
  L.actual = L.reconocer(N.idiomaInicial) || guardado() || L.delNavegador(navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language]);

  N.idioma = L;
})(Narrador);

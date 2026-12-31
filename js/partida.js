// Estado de una partida: valores, listas, escenas, diario y preguntas respondidas.
// Se guarda con N.almacen (en el navegador o en la carpeta elegida) y se puede exportar/importar como archivo .json.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.idioma.t;
  const U = N.utiles;
  const S = () => N.almacen;

  const PREFIJO = "narrador.partida.";
  const PAPELERA = "narrador.papelera.";
  const CLAVE_ULTIMA = "narrador.ultima";
  const FORMATO = 1;

  class Partida {
    constructor(datos) {
      this.datos = datos;
      this.alCambiar = null; // la interfaz se suscribe acá
    }

    static nueva(nombre, paquetes) {
      const ahora = new Date().toISOString();
      return new Partida({
        formato: FORMATO,
        id: U.nuevoId(),
        nombre: nombre || T("partida.partida_sin_nombre"),
        creada: ahora,
        actualizada: ahora,
        paquetes: paquetes || [],
        opciones: {},
        valores: {},
        listas: {},
        escenas: [],
        diario: [],
        preguntas: [],
        contexto: [],
      });
    }

    // ---- Guardado ----

    static desdeJson(texto) {
      const d = typeof texto === "string" ? JSON.parse(texto) : texto;
      if (!d || d.formato !== FORMATO || !d.id) throw new Error(T("partida.el_archivo_no_es_una_partida"));
      for (const k of ["opciones", "valores", "listas"]) d[k] = d[k] || {};
      for (const k of ["escenas", "diario", "preguntas", "paquetes", "contexto"]) d[k] = d[k] || [];
      const p = new Partida(d);
      p.separarAnotaciones();
      p.separarAnotacionesContexto();
      p.asegurarNotasDeEscena();
      if (N.mazmorra) { N.mazmorra.sacarGeneradosDeTiradas(p.datos); N.mazmorra.unirTramosViejos(p.datos); }   // no guarda: se guarda con el próximo cambio
      return p;
    }

    static listarGuardadas() {
      const res = [];
      for (const k of S().claves()) {
        if (!k.startsWith(PREFIJO)) continue;
        try {
          const d = JSON.parse(S().leer(k));
          res.push({ id: d.id, nombre: d.nombre, actualizada: d.actualizada, escenas: (d.escenas || []).length, lugar: S().lugarDe(d.id), copiasAutomaticas: d.copiasAutomaticas !== false });
        } catch (e) { /* entrada dañada: se ignora */ }
      }
      return res.sort((a, b) => String(b.actualizada).localeCompare(String(a.actualizada)));
    }

    static abrir(id) {
      const t = S().leer(PREFIJO + id);
      return t ? Partida.desdeJson(t) : null;
    }

    static ultimaId() { return S().leer(CLAVE_ULTIMA); }

    // Borrar la manda a la papelera (pedido del jugador, por si se borra sin querer): queda ahí, con la fecha en
    // `enPapelera`, hasta que se restaura o se borra para siempre. En la carpeta, en la subcarpeta «_papelera».
    static borrar(id) {
      const t = S().leer(PREFIJO + id);
      if (t) {
        try {
          const d = JSON.parse(t);
          d.enPapelera = new Date().toISOString();
          S().escribir(PAPELERA + id, JSON.stringify(d));
        } catch (e) { if (Partida.esFaltaDeLugar(e)) throw e; /* dañada: se borra sin más */ }
      }
      S().quitar(PREFIJO + id);
      if (S().leer(CLAVE_ULTIMA) === id) S().quitar(CLAVE_ULTIMA);
    }

    // [{ id, nombre, enPapelera, escenas, lugar }], la última borrada primero.
    static listarPapelera() {
      const res = [];
      for (const k of S().claves()) {
        if (!k.startsWith(PAPELERA)) continue;
        try {
          const d = JSON.parse(S().leer(k));
          res.push({ id: d.id, nombre: d.nombre, enPapelera: d.enPapelera, escenas: (d.escenas || []).length, lugar: S().lugarDe(d.id) });
        } catch (e) { /* dañada: se ignora */ }
      }
      return res.sort((a, b) => String(b.enPapelera).localeCompare(String(a.enPapelera)));
    }

    // Vuelve a la lista de partidas, en el mismo lugar donde estaba (Chrome o la carpeta). Devuelve si pudo.
    static restaurar(id) {
      const t = S().leer(PAPELERA + id);
      if (!t || S().leer(PREFIJO + id)) return false;
      const d = JSON.parse(t);
      delete d.enPapelera;
      S().escribir(PREFIJO + id, JSON.stringify(d));
      S().quitar(PAPELERA + id);
      return true;
    }

    static borrarParaSiempre(id) { S().quitar(PAPELERA + id); }

    // Copias automáticas (de las partidas en la carpeta): vienen prendidas; `copiasAutomaticas: false` las apaga.
    // Cambiarlo en una partida que no está abierta no toca la fecha de su último cambio.
    static ponerCopiasAutomaticas(id, si) {
      const t = S().leer(PREFIJO + id);
      if (!t) return;
      const d = JSON.parse(t);
      if (si) delete d.copiasAutomaticas; else d.copiasAutomaticas = false;
      S().escribir(PREFIJO + id, JSON.stringify(d));
    }

    // Guarda el texto de una partida (ej. una copia automática) como otra partida, con id nuevo y otro nombre. Si va en
    // la carpeta: armar antes el id, ponerle el lugar con N.almacen.ponerLugar(id, "carpeta") y pasarlo acá.
    static guardarComoNueva(texto, nombre, id) {
      const d = JSON.parse(texto);
      if (!d || d.formato !== FORMATO || !d.id) throw new Error(T("partida.no_es_una_partida_de_the"));
      d.id = id || U.nuevoId();
      d.nombre = nombre || d.nombre;
      delete d.enPapelera;
      S().escribir(PREFIJO + d.id, JSON.stringify(d));
      return d.id;
    }

    // ¿El error es que el navegador se quedó sin lugar (unos 5 MB para todo lo guardado)?
    static esFaltaDeLugar(e) {
      return !!e && (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED" || e.code === 22 || e.code === 1014);
    }

    // Todo lo guardado en el navegador, con su tamaño en caracteres (clave + valor: es lo que cuenta el límite).
    static espacio() { return S().espacio(); }

    // Sin lugar en el navegador, no corta lo que se estaba haciendo: la partida sigue en memoria, `sinLugar` queda
    // marcado y `alGuardar(false)` avisa; cuando vuelve a guardar bien, `alGuardar(true)`.
    guardar() {
      this.datos.actualizada = new Date().toISOString();
      try {
        S().escribir(PREFIJO + this.datos.id, JSON.stringify(this.datos));
        S().escribir(CLAVE_ULTIMA, this.datos.id);
      } catch (e) {
        if (!Partida.esFaltaDeLugar(e)) throw e;
        this.sinLugar = true;
        if (this.alGuardar) this.alGuardar(false);
        return false;
      }
      if (this.sinLugar) { this.sinLugar = false; if (this.alGuardar) this.alGuardar(true); }
      return true;
    }

    cambio() {
      this.guardar();
      if (this.alCambiar) this.alCambiar();
    }

    exportar() { return JSON.stringify(this.datos, null, 2); }

    // ---- Valores ----

    // Un valor con `mazmorra` en su definición (ej. cuántas salas tiene) se guarda en la mazmorra donde estás, no en la
    // partida: cada una tiene el suyo. Devuelve { def, raiz } (raiz: el plano de entrada, o null si no hay ninguno), o null.
    deMazmorra(k) {
      const def = (this.porMazmorra || {})[k];
      if (!def) return null;
      const m = this.planoDeValores ? this.planoDeValores() : null;
      return { def, raiz: m ? N.mazmorra.raiz(this.datos, m) : null };
    }

    // ¿Todavía no se sabe? (un valor de la mazmorra, si no hay ninguna o si todavía no se tiró). El panel muestra «—».
    sinValor(k) {
      const mz = this.deMazmorra(k);
      return !!mz && (!mz.raiz || (!mz.def.cuenta_salas && (mz.raiz.datos || {})[mz.def.mazmorra] === undefined));
    }

    valor(k, def) {
      const mz = this.deMazmorra(k);
      if (mz && mz.raiz) {
        const x = (mz.raiz.datos || {})[mz.def.mazmorra];
        if (x !== undefined) return x;
        // `cuenta_salas`: mientras no se haya guardado, son las salas del plano que ya se ven.
        return mz.def.cuenta_salas ? N.mazmorra.contarSalas(this.datos, mz.raiz, true) : mz.def.inicial || 0;
      }
      const v = this.datos.valores[k];
      return v !== undefined ? v : def && def.inicial !== undefined ? def.inicial : 0;
    }

    fijarValor(k, v, def) {
      let n = Number(v);
      if (Number.isNaN(n)) n = this.valor(k, def);
      if (def && def.min !== undefined) n = Math.max(def.min, n);
      if (def && def.max !== undefined) n = Math.min(def.max, n);
      const mz = this.deMazmorra(k);
      if (mz && mz.raiz) (mz.raiz.datos = mz.raiz.datos || {})[mz.def.mazmorra] = n;
      else this.datos.valores[k] = n;
      this.cambio();
      return n;
    }

    // ---- Listas ----

    lista(k) {
      if (!this.datos.listas[k]) this.datos.listas[k] = [];
      return this.datos.listas[k];
    }

    activos(k) { return this.lista(k).filter((e) => !e.cerrado); }

    // Cuánto entra en un elemento (ej. los puntos de interés de un asentamiento). `def.capacidad` de la lista declara:
    // `campo` (de qué campo del elemento sale el máximo, ej. el tamaño), `valores` (máximo por cada valor de ese campo)
    // y `dentro` (el campo de los otros elementos que dice en cuál están). Los tachados (✓, «liberados») no ocupan lugar.
    // Devuelve { max, usados, libres, llena, ocupados }, o null si no hay capacidad declarada o al elemento le falta el dato.
    capacidad(k, el, def) {
      const cap = def && def.capacidad;
      if (!cap || !el) return null;
      const valor = String((el.campos || {})[cap.campo] || "");
      if (!Object.prototype.hasOwnProperty.call(cap.valores || {}, valor)) return null;
      const max = Number(cap.valores[valor]);
      if (Number.isNaN(max)) return null;
      const ocupados = this.lista(k).filter((x) => !x.cerrado && x.id !== el.id && String((x.campos || {})[cap.dentro] || "") === el.id);
      return { max, usados: ocupados.length, libres: Math.max(0, max - ocupados.length), llena: ocupados.length >= max, ocupados };
    }

    // Id de la última entrada del diario: de ahí se enlaza lo que se anota a mano (la ficha vuelve a ese mensaje).
    ultimoDiarioId() {
      const d = this.datos.diario;
      return d.length ? d[d.length - 1].id : "";
    }

    // `diario`: la entrada de donde salió. Sin dato, la última del diario. Con "proximo", se enlaza a la entrada que se
    // escriba a continuación (algo que crea un procedimiento: la tirada todavía no está en el diario).
    agregar(k, { nombre, notas, campos, diario }) {
      const el = { id: U.nuevoId(), nombre: nombre.trim(), notas: notas || "", campos: campos || {}, cerrado: false, escena: this.numeroEscena() };
      if (diario === "proximo") (this.porEnlazar = this.porEnlazar || []).push(el);
      else if (diario || this.ultimoDiarioId()) el.diario = diario || this.ultimoDiarioId();
      this.lista(k).push(el);
      this.cambio();
      return el;
    }

    // Los campos de texto que el paquete marca `antes_del_nombre` (ej. el código de una casilla) también sirven para nombrar un elemento.
    usarContenido(c) {
      this.aliasCampos = {};
      for (const [k, def] of Object.entries((c && c.estado && c.estado.listas) || {})) {
        const ks = Object.entries(def.campos || {}).filter(([, d]) => d.antes_del_nombre).map(([ck]) => ck);
        if (ks.length) this.aliasCampos[k] = ks;
      }
      this.porMazmorra = {};
      for (const [k, def] of Object.entries((c && c.estado && c.estado.valores) || {})) if (def.mazmorra && N.mazmorra) this.porMazmorra[k] = def;
      this.pasarValoresAMazmorras();
    }

    // Partidas de antes, con un solo valor para todas las mazmorras: lo que decía queda en el plano actual como `<campo>_antes`
    // (podía ser de otra: el paquete decide si sirve). Las que ya se generaron enteras tienen las salas que se armaron.
    pasarValoresAMazmorras() {
      const ks = Object.keys(this.porMazmorra), MZ = N.mazmorra;
      if (!ks.length) return;
      const st = this.datos.mazmorras, act = st && st.mapas.length ? MZ.raiz(this.datos, MZ.actual(this.datos)) : null;
      for (const k of ks) {
        const v = this.datos.valores[k], campo = this.porMazmorra[k].mazmorra;
        if (v === undefined) continue;
        if (act && !act.interior && Number(v) > 0 && !(Number((act.datos || {})[campo]) > 0)) (act.datos = act.datos || {})[campo + "_antes"] = Number(v);
        delete this.datos.valores[k];
      }
      for (const m of (st && st.mapas) || []) {
        if (m.base || m.interior || !m.gen || Number((m.datos || {}).salas) > 0) continue;
        const n = MZ.contarSalas(this.datos, m);
        if (n) (m.datos = m.datos || {}).salas = n;
      }
    }

    // Listas que un paquete juntó en otra (`absorbe` en la lista nueva, ej. los Relojes y los Conflictos dentro de los
    // Marcadores de progreso): sus elementos pasan a la lista nueva con el mismo id, con los `campos` que dice el paquete
    // (expresiones con `el`, el elemento como estaba). Todo lo que los nombraba con `{ lista, id }` (diario, botones,
    // conexiones…) pasa a nombrar la lista nueva. Antes de tocar nada guarda una copia de la partida como estaba
    // (`narrador.respaldo.<id>`), una sola vez. Devuelve { movidos, respaldo } (respaldo: true, false si no entró, o null).
    absorberListas(c) {
      const E = N.expresiones;
      const res = { movidos: 0, respaldo: null };
      const listas = (c && c.estado && c.estado.listas) || {};
      for (const [k, def] of Object.entries(listas)) {
        for (const a of [].concat(def.absorbe || [])) {
          const de = a && a.lista;
          if (!de || de === k || listas[de] || !Array.isArray(this.datos.listas[de])) continue;
          const viejos = this.datos.listas[de];
          if (res.respaldo === null) res.respaldo = this.guardarRespaldo();
          const ids = new Set(viejos.map((e) => e.id));
          for (const el of viejos) {
            const campos = Object.assign({}, el.campos || {});
            for (const [ck, ex] of Object.entries(a.campos || {})) {
              try { const v = E.evaluar(String(ex), { el }); if (v !== undefined && v !== null) campos[ck] = typeof v === "number" ? String(v) : v; } catch (e) { /* se deja como estaba */ }
            }
            this.lista(k).push(Object.assign({}, el, { campos }));
            res.movidos++;
          }
          delete this.datos.listas[de];
          if (this.datos.ultimos && this.datos.ultimos[de] !== undefined) {
            if (!this.datos.ultimos[k]) this.datos.ultimos[k] = this.datos.ultimos[de];
            delete this.datos.ultimos[de];
          }
          if (this.datos.ultimosId && this.datos.ultimosId[de] !== undefined) {
            if (!this.datos.ultimosId[k]) this.datos.ultimosId[k] = this.datos.ultimosId[de];
            delete this.datos.ultimosId[de];
          }
          const visto = new Set();
          const recorrer = (x) => {
            if (!x || typeof x !== "object" || visto.has(x)) return;
            visto.add(x);
            if (Array.isArray(x)) { x.forEach(recorrer); return; }
            if (x.lista === de && (x.id === undefined || ids.has(x.id))) x.lista = k;
            else if (x.lista === "'" + de + "'") x.lista = "'" + k + "'"; // parámetros de botones ya guardados
            for (const v of Object.values(x)) recorrer(v);
          };
          for (const [clave, v] of Object.entries(this.datos)) if (clave !== "listas") recorrer(v);
        }
      }
      return res;
    }

    // Valores de campo que un paquete reemplazó (`antes` en un valor del campo, ej. la relación «amado» pasó a «aliado»):
    // los elementos que todavía tienen el valor viejo pasan al nuevo. Antes de tocar nada guarda una copia de la partida
    // (la misma que `absorberListas`). Devuelve { cambiados, respaldo }.
    convertirValores(c) {
      const res = { cambiados: 0, respaldo: null };
      const listas = (c && c.estado && c.estado.listas) || {};
      for (const [k, def] of Object.entries(listas)) {
        const elementos = this.datos.listas[k];
        if (!Array.isArray(elementos) || !elementos.length) continue;
        for (const [ck, cd] of Object.entries(def.campos || {})) {
          const mapa = {};
          for (const v of cd.valores || []) for (const a of [].concat(v.antes || [])) if (String(a) !== v.id) mapa[String(a)] = v.id;
          if (!Object.keys(mapa).length) continue;
          for (const el of elementos) {
            const v = el.campos && el.campos[ck];
            if (v === undefined || v === null || !Object.prototype.hasOwnProperty.call(mapa, String(v))) continue;
            if (res.respaldo === null) res.respaldo = this.guardarRespaldo();
            el.campos[ck] = mapa[String(v)];
            res.cambiados++;
          }
        }
      }
      return res;
    }

    // Campos que un campo `relaciones` reemplazó (`junta`, ej. «Relación con el PJ», «Amigos / aliados» y «Enemigos»): sus datos
    // pasan al campo nuevo y el campo viejo se borra del elemento. `{ campo, con: "pjs" }`: un valor suelto (la relación con
    // «el PJ») vale para cada elemento de esa lista; `{ campo, valor: "aliado" }`: una lista de ids, cada uno con ese nivel.
    // Se aplican en orden (lo de más abajo gana: un tilde en Aliados pisa la relación general). Los valores viejos pasan por
    // los `antes` de los niveles (ej. «amado» → «aliado»); lo que no es un nivel se descarta, y el nivel por defecto no se
    // guarda. Antes de tocar nada guarda una copia de la partida. Devuelve { cambiados, respaldo, textos } (textos:
    // los nombres de los campos nuevos, para el aviso).
    convertirRelaciones(c) {
      const res = { cambiados: 0, respaldo: null, textos: [] };
      const listas = (c && c.estado && c.estado.listas) || {};
      for (const [k, def] of Object.entries(listas)) {
        const elementos = this.datos.listas[k];
        if (!Array.isArray(elementos) || !elementos.length) continue;
        for (const [ck, cd] of Object.entries(def.campos || {})) {
          if (cd.tipo !== "relaciones" || !cd.junta) continue;
          const junta = [].concat(cd.junta).filter((j) => j && j.campo && j.campo !== ck);
          if (!junta.length) continue;
          const niveles = new Set((cd.niveles || []).map((v) => v.id));
          const mapa = {};
          for (const v of cd.niveles || []) for (const a of [].concat(v.antes || [])) mapa[String(a)] = v.id;
          const nivel = (x) => { const t = String(x); const n = Object.prototype.hasOwnProperty.call(mapa, t) ? mapa[t] : t; return niveles.has(n) ? n : null; };
          for (const el of elementos) {
            const cs = el.campos;
            if (!cs || !junta.some((j) => Object.prototype.hasOwnProperty.call(cs, j.campo))) continue;
            if (res.respaldo === null) res.respaldo = this.guardarRespaldo();
            const rel = Object.assign({}, cs[ck] && typeof cs[ck] === "object" && !Array.isArray(cs[ck]) ? cs[ck] : {});
            const poner = (id, n) => {
              if (!n || String(id) === el.id) return;
              if (n === String(cd.defecto || "")) delete rel[String(id)]; else rel[String(id)] = n;
            };
            for (const j of junta) {
              const v = cs[j.campo];
              if (v === undefined || v === null || v === "") continue;
              if (j.con) { const n = nivel(v); if (n) for (const o of this.lista(j.con)) poner(o.id, n); }
              else if (Array.isArray(v)) { const n = nivel(j.valor); for (const id of v) poner(id, n); }
            }
            for (const j of junta) delete cs[j.campo];
            if (Object.keys(rel).length) cs[ck] = rel; else delete cs[ck];
            res.cambiados++;
            if (!res.textos.includes(cd.texto || ck)) res.textos.push(cd.texto || ck);
          }
        }
      }
      return res;
    }

    // Copia de la partida como está, antes de convertirla. Si ya hay una, no la pisa (queda la más vieja), salvo con
    // `reemplazar` (al rehacer las mazmorras, el jugador pidió que la copia sea de justo antes, con todo lo jugado).
    guardarRespaldo(reemplazar) {
      const clave = "narrador.respaldo." + this.datos.id;
      try {
        if (!reemplazar && S().leer(clave)) return true;
        S().escribir(clave, JSON.stringify(Object.assign({}, this.datos, { respaldo: new Date().toISOString() })));
        return true;
      } catch (e) { return false; }
    }

    // ---- Paquetes en dos idiomas ----
    // La partida no guarda quién activó cada paquete, así que no se sabe si alguien los quiso juntos: se pregunta al abrirla,
    // una sola vez. La respuesta queda en `idioma_elegido`: un idioma, o "todos".

    // Los idiomas entre los que falta elegir (vacío: no hay nada que preguntar).
    idiomasPorElegir() {
      const idiomas = this.datos.idioma_elegido ? [] : N.paquetes.idiomasDe(this.datos.paquetes);
      return idiomas.length > 1 ? idiomas : [];
    }

    // Los paquetes activos que se apagarían al dejar solo ese idioma. Los que no dicen el suyo, o no están instalados, quedan.
    paquetesDeOtroIdioma(idioma) {
      return this.datos.paquetes.filter((id) => N.paquetes.disponibles.has(id) && N.paquetes.deOtroIdioma(N.paquetes.disponibles.get(id).datos, idioma));
    }

    // Deja solo los paquetes de ese idioma, con copia de justo antes; con "todos" no toca la lista. Devuelve los que apagó,
    // o null si no se pudo guardar la copia: entonces no cambia nada y queda sin contestar.
    elegirIdioma(idioma) {
      const fuera = idioma === "todos" ? [] : this.paquetesDeOtroIdioma(idioma);
      if (fuera.length && !this.guardarRespaldo(true)) return null;
      this.datos.paquetes = this.datos.paquetes.filter((id) => !fuera.includes(id));
      this.datos.idioma_elegido = idioma;
      this.guardar();
      return fuera;
    }

    aliasDe(k, el) {
      return ((this.aliasCampos || {})[k] || []).map((ck) => String((el.campos || {})[ck] || "").trim()).filter(Boolean);
    }

    // Varios elementos de una vez (una sola vez se guarda): [{ nombre, notas, campos, extra }]. `extra` se suma al elemento.
    agregarVarios(k, items) {
      const escena = this.numeroEscena();
      for (const it of items) this.lista(k).push(Object.assign({ id: U.nuevoId(), nombre: it.nombre.trim(), notas: it.notas || "", campos: it.campos || {}, cerrado: false, escena }, it.extra || {}));
      this.cambio();
    }

    // Borra lo agregado en un lote, salvo lo que ya tiene registro (algo que el jugador fue anotando).
    quitarLote(k, lote) {
      const antes = this.lista(k).length;
      this.datos.listas[k] = this.lista(k).filter((e) => e.generado !== lote || (e.registro || []).length);
      this.cambio();
      return antes - this.lista(k).length;
    }

    // El nombre con el que se nombra un elemento sin confundirlo con otro que se llame igual (ej. varias casillas
    // «Pradera»): su nombre o, si está repetido, su primer alias (el código de la casilla).
    nombreUnico(k, el) {
      if (!el) return null;
      const n = U.normalizar(el.nombre);
      const repetido = this.lista(k).some((x) => x !== el && U.normalizar(x.nombre) === n);
      return (repetido && this.aliasDe(k, el)[0]) || el.nombre;
    }

    // Dónde está el jugador en el mapa de una lista (el 📍): el elemento guardado al moverse, o null.
    ubicacion(k) {
      const cfg = ((this.datos.mapas || {})[k]) || {};
      if (!cfg.aquiId) return null;
      return this.lista(k).find((e) => e.id === cfg.aquiId && !e.cerrado) || null;
    }

    // Sube por el campo `padre` (ej. «dentro de») hasta el primer elemento que tenga `campo` (ej. el tamaño de un
    // asentamiento): de una posada, al pueblo donde está. Si ninguno lo tiene, devuelve el mismo elemento.
    subir(k, el, padre, campo) {
      let x = el;
      const vistos = new Set();
      while (x && !vistos.has(x.id)) {
        if (String((x.campos || {})[campo] || "") !== "") return x;
        vistos.add(x.id);
        const id = (x.campos || {})[padre];
        x = id ? this.lista(k).find((e) => e.id === id) || null : null;
      }
      return el;
    }

    // Por nombre o alias (ej. el código de una casilla). Lo que no está tachado va primero: una casilla tachada y la que
    // el mapa generó después en el mismo lugar tienen el mismo código, y se habla de la que se ve en el mapa.
    // Si varios se llaman igual (ej. dos «Mina» sin código), gana el último mencionado de la lista (el que se nombró con su
    // ficha, ver `mencionar`): así las tiradas siguen en el que estás usando y no saltan a otro con el mismo nombre.
    buscar(k, nombre) {
      const n = U.normalizar(nombre).replace(/_/g, " ");
      const items = this.lista(k);
      const porNombre = (e) => U.normalizar(e.nombre) === n, porAlias = (e) => this.aliasDe(k, e).some((a) => U.normalizar(a) === n);
      const abiertos = items.filter((e) => !e.cerrado), tachados = items.filter((e) => e.cerrado);
      const u = this.ultimoPorId(k);
      if (u && (porNombre(u) || porAlias(u)) && (!u.cerrado || !abiertos.some((e) => porNombre(e) || porAlias(e)))) return u;
      return abiertos.find(porNombre) || abiertos.find(porAlias) || tachados.find(porNombre) || tachados.find(porAlias) || null;
    }

    // El elemento que se mencionó por última vez desde su ficha (o el mapa), si todavía existe; null si no se sabe cuál.
    ultimoPorId(k) {
      const id = this.datos.ultimosId ? this.datos.ultimosId[k] : null;
      return (id && this.lista(k).find((e) => e.id === id)) || null;
    }

    // El último mencionado de una lista (el elemento, no el nombre), o null.
    ultimo(k) {
      const nombre = this.datos.ultimos ? this.datos.ultimos[k] : null;
      return nombre ? this.buscar(k, String(nombre)) : null;
    }

    editar(k, id, cambios) {
      const el = this.lista(k).find((e) => e.id === id);
      if (!el) return null;
      // Si se renombra el último mencionado de la lista (ej. el conflicto en curso), sigue siéndolo con el nombre nuevo.
      const ult = this.datos.ultimos ? this.datos.ultimos[k] : null;
      const eraUltimo = cambios.nombre !== undefined && cambios.nombre !== el.nombre && ult &&
        [el.nombre, this.nombreUnico(k, el)].some((n) => U.normalizar(String(ult)) === U.normalizar(n));
      // Si es una mazmorra, su plano se acuerda de las notas de antes (ahí puede estar el tamaño), por si se borran.
      if (cambios.notas !== undefined && cambios.notas !== el.notas && el.notas && this.datos.mazmorras) {
        const m = this.datos.mazmorras.mapas.find((x) => x.lugar === el.id && !x.base && !x.interior);
        if (m && (m.datos || {}).notas_antes === undefined) (m.datos = m.datos || {}).notas_antes = String(el.notas);
      }
      Object.assign(el, cambios);
      if (eraUltimo) this.datos.ultimos[k] = this.nombreUnico(k, el);
      this.cambio();
      return el;
    }

    // Registro de un elemento: líneas con lo que se fue sabiendo (texto, de dónde salió y en qué escena).
    agregarRegistro(k, id, { texto, origen, diario }) {
      const el = this.lista(k).find((e) => e.id === id);
      texto = String(texto || "").trim();
      if (!el || !texto) return null;
      const r = { id: U.nuevoId(), texto, origen: origen || "", escena: this.numeroEscena(), fecha: new Date().toISOString() };
      if (diario || this.ultimoDiarioId()) r.diario = diario || this.ultimoDiarioId();
      el.registro = (el.registro || []).concat(r);
      this.cambio();
      return r;
    }

    quitarRegistro(k, id, idRegistro) {
      const el = this.lista(k).find((e) => e.id === id);
      if (!el) return;
      el.registro = (el.registro || []).filter((r) => r.id !== idRegistro);
      this.cambio();
    }

    // Notas sumadas a un elemento desde el diario (un evento, «@PNJ: texto», una sugerencia aceptada…): cada una es un
    // cuadro aparte en la ficha, con «↩ ver en el diario». `el.notas` queda para lo que se escribe a mano en la ficha.
    // `diario`: la entrada de donde salió; sin dato, la última del diario; con "proximo", la que se escriba a continuación.
    // `escena`: la de esa entrada (sin dato, la actual). `de`: si es la copia corregida en la ficha de algo del diario
    // que no es nota (ej. "tirada"), qué era: el diario no cambia; con × vuelve a verse el original.
    anotarEn(k, id, { texto, diario, escena, de }) {
      const el = this.lista(k).find((e) => e.id === id);
      texto = String(texto || "").trim();
      if (!el || !texto) return null;
      const a = { id: U.nuevoId(), texto, escena: escena !== undefined ? escena : this.numeroEscena(), fecha: new Date().toISOString() };
      if (de) a.de = de;
      if (diario === "proximo") (this.porEnlazar = this.porEnlazar || []).push(a);
      else if (diario || this.ultimoDiarioId()) a.diario = diario || this.ultimoDiarioId();
      el.anotaciones = (el.anotaciones || []).concat(a);
      this.cambio();
      return a;
    }

    editarAnotacion(k, id, idNota, texto) {
      const el = this.lista(k).find((e) => e.id === id);
      const a = el && (el.anotaciones || []).find((x) => x.id === idNota);
      texto = String(texto || "").trim();
      if (!a || !texto || texto === a.texto) return false;
      a.texto = texto;
      this.cambio();
      return true;
    }

    // Las notas sumadas a fichas durante una escena ({ lista, el, a }) y las líneas del Registro de esa escena
    // ({ lista, el, a, registro: true }), en el orden de las listas: también se ven (y se corrigen) en la nota de esa
    // escena, en Contexto. Es la misma nota: no hay copia.
    anotacionesDeEscena(numero) {
      const r = [];
      for (const [k, els] of Object.entries(this.datos.listas || {})) {
        for (const el of els || []) {
          for (const a of el.anotaciones || []) if (a.escena === numero) r.push({ lista: k, el, a });
          for (const a of el.registro || []) if (a.escena === numero) r.push({ lista: k, el, a, registro: true });
        }
      }
      return r;
    }

    // Corrige una línea del Registro (vacía o igual, no hace nada). Devuelve si cambió.
    editarRegistro(k, id, idRegistro, texto) {
      const el = this.lista(k).find((e) => e.id === id);
      const r = el && (el.registro || []).find((x) => x.id === idRegistro);
      texto = String(texto || "").trim();
      if (!r || !texto || texto === r.texto) return false;
      r.texto = texto;
      this.cambio();
      return true;
    }

    quitarAnotacion(k, id, idNota) {
      const el = this.lista(k).find((e) => e.id === id);
      if (!el) return;
      el.anotaciones = (el.anotaciones || []).filter((x) => x.id !== idNota);
      this.cambio();
    }

    // Antes, lo sumado desde el diario se pegaba al final de `el.notas`. Separa en cuadros lo que se puede reconocer
    // (sigue igual en las notas y se sabe de qué mensaje vino): las notas «@PNJ: texto» (`notaDe` + `agregado`) y las
    // sugerencias «¿Anotar en…?» aceptadas. Lo demás (o lo que el jugador editó) queda en las notas. Se hace una sola vez.
    separarAnotaciones() {
      if (this.datos.anotacionesSeparadas) return 0;
      let n = 0;
      const separar = (k, id, texto, e) => {
        const el = this.lista(k).find((x) => x.id === id);
        texto = String(texto || "").trim();
        if (!el || !texto) return;
        const notas = String(el.notas || ""), i = notas.indexOf(texto);
        if (i < 0) return;
        el.notas = (notas.slice(0, i) + "\n\n" + notas.slice(i + texto.length)).replace(/\n{3,}/g, "\n\n").trim();
        el.anotaciones = (el.anotaciones || []).concat({ id: U.nuevoId(), texto, escena: e.escena, fecha: e.fecha, diario: e.id });
        n++;
      };
      for (const e of this.datos.diario) {
        if (e.descartada) continue;
        if (e.notaDe && e.agregado) separar(e.notaDe.lista, e.notaDe.id, e.agregado, e);
        for (const s of e.sugerencias || []) if (s.tipo === "nota-en" && s.estado === "anotada" && s.id) separar(s.lista, s.id, s.texto, e);
      }
      // La marca queda solo si se separó algo (así una partida que no tenía nada que separar se exporta igual que antes).
      if (n) this.datos.anotacionesSeparadas = true;
      return n;
    }

    // Lo mismo en las notas de Contexto: antes, «>> Título: texto» y «> Título: texto» pegaban el texto al final de la nota
    // como una viñeta («• texto»). Cada viñeta que sigue igual y se sabe de qué mensaje vino pasa a un cuadro. Una sola vez.
    separarAnotacionesContexto() {
      if (this.datos.contextoSeparado) return 0;
      let n = 0;
      for (const e of this.datos.diario) {
        if (e.descartada || e.tipo !== "contexto" || !e.notaId) continue;
        const nota = this.notasContexto().find((x) => x.id === e.notaId);
        const texto = String(e.texto || "").trim();
        if (!nota || !texto || texto.includes("\n")) continue;
        const lineas = String(nota.texto || "").split("\n");
        const i = lineas.findIndex((l) => l.trim() === "• " + texto);
        if (i < 0) continue;
        lineas.splice(i, 1);
        nota.texto = lineas.join("\n").trim();
        nota.anotaciones = (nota.anotaciones || []).concat({ id: U.nuevoId(), texto, escena: e.escena, fecha: e.fecha, diario: e.id });
        n++;
      }
      if (n) this.datos.contextoSeparado = true;
      return n;
    }

    // Todo lo anotado de un elemento en un solo texto (las notas escritas a mano y las sumadas desde el diario), para
    // lo que lee las notas sin mostrarlas por separado: las Pistas, el buscador, el mapa.
    static textoNotas(el) {
      return [el && el.notas].concat(((el && el.anotaciones) || []).map((a) => a.texto)).map((t) => String(t || "").trim()).filter(Boolean).join("\n\n");
    }

    // Recuerda el último nombre mencionado de cada lista (los procedimientos lo leen como ultimo.<lista>).
    // `id` (opcional): cuál es, cuando se sabe (desde su ficha, el mapa, al agregarlo); sirve si otro se llama igual. Sin `id`
    // (ej. nombrado en el texto), se sigue con el mismo elemento si el nombre es suyo; si no, se olvida cuál era.
    mencionar(k, nombre, id) {
      if (!this.datos.ultimos) this.datos.ultimos = {};
      this.datos.ultimos[k] = nombre;
      if (!this.datos.ultimosId) this.datos.ultimosId = {};
      const el = id ? this.lista(k).find((e) => e.id === id) : this.ultimoPorId(k);
      const n = U.normalizar(String(nombre || "")).replace(/_/g, " ");
      const suyo = el && [el.nombre].concat(this.aliasDe(k, el)).some((x) => U.normalizar(x) === n);
      if (el && (id || suyo)) this.datos.ultimosId[k] = el.id;
      else delete this.datos.ultimosId[k];
      this.guardar();
    }

    quitar(k, id) {
      this.datos.listas[k] = this.lista(k).filter((e) => e.id !== id);
      if (N.conexiones) N.conexiones.quitarDe(this, k, id);
      this.cambio();
    }

    // ---- Escenas ----

    numeroEscena() {
      const e = this.escenaActual();
      return e ? e.numero : 0;
    }

    escenaActual() {
      const es = this.datos.escenas;
      return es.length ? es[es.length - 1] : null;
    }

    abrirEscena({ expectativa, tipo }) {
      const previa = this.escenaActual();
      if (previa && previa.abierta) previa.abierta = false;
      const e = { numero: (previa ? previa.numero : 0) + 1, expectativa: expectativa || "", tipo: tipo || "", abierta: true, inicio: new Date().toISOString() };
      this.datos.escenas.push(e);
      this.anotar({ tipo: "escena", texto: T("partida.escena", { numero: e.numero }) + (e.tipo ? " · " + e.tipo : ""), expectativa: e.expectativa });
      this.notaDeEscena(e.numero, true);
      return e;
    }

    // La nota de Contexto de una escena (la primera con ese `escena`): ahí van la premisa (que se guarda en la escena) y,
    // como cuadros, las notas «> texto» de la escena. (Ya no tiene Texto propio: solo muestra el que tenía de antes.)
    // Con `crear`, si no existe se crea («Escena N», con el Texto vacío).
    notaDeEscena(numero, crear) {
      const n = this.notasContexto().find((x) => x.escena === numero);
      if (n || !crear || !this.datos.escenas.some((s) => s.numero === numero)) return n || null;
      return this.agregarContexto({ titulo: T("partida.escena", { numero }), texto: "", escena: numero });
    }

    // Las notas «> texto» de una escena (entradas del diario), sin las descartadas.
    notasDeEscena(numero) {
      return this.datos.diario.filter((x) => x.escena === numero && x.tipo === "nota" && x.deEscena && !x.descartada);
    }

    // Partidas de antes de que cada escena tuviera su nota de Contexto: crea las que faltan. Un resumen que ya existía
    // para esa escena pasa a ser su nota: el título por defecto («Resumen de la escena N») pasa a «Escena N» y las líneas
    // que repetían sus notas «> texto» (que ahora se ven como cuadros en la nota) se sacan del texto. Lo último, una sola vez.
    // (Se llama al abrir la partida: no la guarda ni toca su fecha; se guarda con el próximo cambio.)
    asegurarNotasDeEscena() {
      const limpiar = !this.datos.escenasEnContexto;
      let limpio = false;
      for (const s of this.datos.escenas) {
        const previa = this.notaDeEscena(s.numero);
        if (!previa) {
          const ahora = new Date().toISOString();
          this.notasContexto().push({ id: U.nuevoId(), titulo: T("partida.escena", { numero: s.numero }), texto: "", creada: ahora, actualizada: ahora, escena: s.numero });
          continue;
        }
        if (!limpiar) continue;
        if (U.normalizar(previa.titulo) === U.normalizar(N.idioma.en("es", "partida.resumen_de_la_escena", { numero: s.numero }))) { previa.titulo = T("partida.escena", { numero: s.numero }); limpio = true; }
        const repetidas = new Set(this.notasDeEscena(s.numero).map((e) => "• " + String(e.texto || "").trim()));
        const lineas = String(previa.texto || "").split("\n"), quedan = lineas.filter((l) => !repetidas.has(l.trim()));
        if (quedan.length !== lineas.length) { previa.texto = quedan.join("\n"); limpio = true; }
      }
      // La marca queda solo si se limpió algo (así una partida que no tenía nada que limpiar se exporta igual que antes).
      if (limpio) this.datos.escenasEnContexto = true;
    }

    cerrarEscena() {
      const e = this.escenaActual();
      if (e && e.abierta) {
        e.abierta = false;
        e.fin = new Date().toISOString();
        this.cambio();
      }
    }

    // Vuelve a abrir la escena cerrada, solo si es la última (si ya se abrió otra, no se puede). Devuelve si lo hizo.
    reabrirEscena(numero) {
      const e = this.escenaActual();
      if (!e || e.abierta || e.numero !== numero) return false;
      e.abierta = true;
      delete e.fin;
      this.cambio();
      return true;
    }

    // ---- Diario ----

    // entrada: { tipo: "jugada" | "nota" | "escena" | "sistema", texto, interpretacion?, interp?, lineas?, sugerencias?, sobre?, significado? }
    // Con `despuesDe`, se inserta detrás de esa entrada (y de las notas colgadas de ella).
    anotar(entrada, despuesDe) {
      const e = Object.assign({ id: U.nuevoId(), fecha: new Date().toISOString(), escena: this.numeroEscena() }, entrada);
      for (const el of this.porEnlazar || []) el.diario = e.id;
      this.porEnlazar = [];
      const d = this.datos.diario;
      let i = despuesDe ? d.findIndex((x) => x.id === despuesDe) : -1;
      if (i < 0) d.push(e);
      else {
        while (i + 1 < d.length && d[i + 1].sobre === despuesDe) i++;
        d.splice(i + 1, 0, e);
      }
      this.cambio();
      return e;
    }

    // Corrige el texto de una nota ya escrita (y sus sugerencias, que dependen del texto).
    editarNota(id, texto, sugerencias) {
      const e = this.entradaDiario(id);
      if (!e || e.tipo !== "nota") return null;
      e.texto = texto;
      e.editada = true;
      e.sugerencias = (sugerencias || []).slice();
      this.cambio();
      return e;
    }

    // Lo que significa una tirada, escrito por el jugador (botón «Interpretación» del diario). Vive en la misma entrada, en
    // `significado` (`interpretacion` ya era otra cosa: el texto de la etiqueta, y las partidas guardadas lo usan).
    // Sirve para escribirlo y para corregirlo. Un texto vacío no cambia nada: para sacarlo está `borrarSignificado`.
    guardarSignificado(id, texto) {
      const e = this.entradaDiario(id);
      texto = String(texto || "").trim();
      if (!e || e.tipo !== "jugada" || !texto) return null;
      if (texto !== e.significado) { e.significado = texto; this.cambio(); }
      return e;
    }

    borrarSignificado(id) {
      const e = this.entradaDiario(id);
      if (!e || !e.significado) return false;
      delete e.significado;
      this.cambio();
      return true;
    }

    entradaDiario(id) { return this.datos.diario.find((e) => e.id === id) || null; }

    // Una tirada descartada (porque se corrigió la interpretación) queda tachada; no cuenta como respuesta.
    descartar(id) {
      const e = this.entradaDiario(id);
      if (!e) return;
      e.descartada = true;
      // Si la tirada había dibujado algo en un mapa de mazmorra, se saca (una sola vez).
      if (e.mazmorra && N.mazmorra) { N.mazmorra.deshacerCambio(this.datos, e.mazmorra); delete e.mazmorra; }
      this.datos.preguntas = this.datos.preguntas.filter((p) => p.diario !== id);
      this.cambio();
    }

    // La última entrada de la que puede colgar una nota (una tirada o una escena).
    ultimaAnotable() {
      const d = this.datos.diario;
      for (let i = d.length - 1; i >= 0; i--) {
        if ((d[i].tipo === "jugada" || d[i].tipo === "escena") && !d[i].descartada) return d[i];
      }
      return null;
    }

    // Borrar la entrada de una escena borra la escena entera (con sus entradas); la anterior se reabre si había quedado abierta al empezar esta.
    borrarDelDiario(id) {
      const ent = this.entradaDiario(id);
      if (ent && ent.tipo === "escena") {
        const num = ent.escena;
        const ids = new Set(this.datos.diario.filter((e) => e.escena === num).map((e) => e.id));
        this.datos.diario = this.datos.diario.filter((e) => !ids.has(e.id));
        this.datos.preguntas = this.datos.preguntas.filter((p) => !ids.has(p.diario));
        this.datos.escenas = this.datos.escenas.filter((s) => s.numero !== num);
        // Su nota de Contexto se va con ella (si no, la próxima escena con ese número heredaría la nota vieja).
        const nota = this.notaDeEscena(num);
        if (nota) this.datos.contexto = this.notasContexto().filter((x) => x !== nota);
        this.quitarNotasDeDiario(ids, num);
        const previa = this.escenaActual();
        if (previa && !previa.fin) previa.abierta = true;
        this.cambio();
        return;
      }
      this.datos.diario = this.datos.diario.filter((e) => e.id !== id);
      this.datos.preguntas = this.datos.preguntas.filter((p) => p.diario !== id);
      this.quitarNotasDeDiario(new Set([id]));
      this.cambio();
    }

    // Las notas sumadas a fichas y a notas de Contexto que salieron de esas entradas del diario (ej. la nota que deja
    // Avanzar / Retroceder un hilo): [{ lista, el, a }] para fichas, [{ nota, a }] para Contexto. Con `escena`, también
    // las de fichas de esa escena sin enlace (si no, la próxima escena con ese número las heredaría en su nota).
    notasDeDiario(ids, escena) {
      const r = [];
      for (const [k, els] of Object.entries(this.datos.listas || {})) {
        for (const el of els || []) {
          for (const a of el.anotaciones || []) if (a.diario ? ids.has(a.diario) : escena && a.escena === escena) r.push({ lista: k, el, a });
        }
      }
      for (const n of this.notasContexto()) for (const a of n.anotaciones || []) if (a.diario && ids.has(a.diario)) r.push({ nota: n, a });
      return r;
    }

    // Al borrar entradas del diario se van también las notas que salieron de ellas (ver `notasDeDiario`). El Registro
    // de los lugares queda (es lo que se sabe del lugar).
    quitarNotasDeDiario(ids, escena) {
      for (const { el, nota, a } of this.notasDeDiario(ids, escena)) {
        const de = el || nota;
        de.anotaciones = de.anotaciones.filter((x) => x !== a);
      }
    }

    // ---- Contexto: notas de la partida (situación inicial, trama, resúmenes de escena…) ----
    // Es del motor, no de un paquete: { id, titulo, texto, escena?, siempre?, creada, actualizada }. `siempre` es
    // la casilla «Siempre presente» (ver js/consulta.js); sin marcar, el dato no está.
    // Las marcas @/# del texto se leen con las listas de los paquetes activos (ver `etiquetasDe` en la interfaz).

    notasContexto() {
      if (!this.datos.contexto) this.datos.contexto = [];
      return this.datos.contexto;
    }

    agregarContexto({ titulo, texto, escena }) {
      const ahora = new Date().toISOString();
      const n = { id: U.nuevoId(), titulo: String(titulo || "").trim(), texto: String(texto || ""), creada: ahora, actualizada: ahora };
      if (escena) n.escena = escena;
      this.notasContexto().push(n);
      this.cambio();
      return n;
    }

    // «>> Título: texto» desde la ventana de texto. Sin «Título:», el título es el comienzo del texto. Si no hay una nota
    // con ese título, se crea (con el Texto vacío). El texto va en un cuadro aparte de la nota (ver `anotarEnContexto`).
    // Devuelve { nota, sumada, agregado } o null si no hay texto.
    anotarContexto(crudo) {
      crudo = String(crudo || "").trim();
      if (!crudo) return null;
      const m = /^([^:\n]{1,60}):\s*([\s\S]+)$/.exec(crudo);
      const titulo = m ? m[1].trim() : crudo.split(/\s+/).slice(0, 6).join(" ").slice(0, 40);
      const texto = m ? m[2].trim() : crudo;
      const clave = U.normalizar(titulo);
      const previa = this.notasContexto().find((n) => U.normalizar(n.titulo) === clave);
      const nota = previa || this.agregarContexto({ titulo, texto: "" });
      this.anotarEnContexto(nota.id, { texto, diario: "proximo" });
      return { nota, sumada: !!previa, agregado: texto };
    }

    // «> Título: texto»: suma el texto a una nota de Contexto que YA existe (mismo título, sin distinguir mayúsculas ni
    // tildes), en un cuadro aparte. Devuelve { nota, agregado } o null si no hay una nota con ese título (entonces es una nota de escena).
    sumarAContexto(crudo) {
      const m = /^([^:\n]{1,60}):\s*([\s\S]+)$/.exec(String(crudo || "").trim());
      if (!m) return null;
      const clave = U.normalizar(m[1].trim());
      const previa = this.notasContexto().find((n) => U.normalizar(n.titulo) === clave);
      if (!previa) return null;
      const texto = m[2].trim();
      this.anotarEnContexto(previa.id, { texto, diario: "proximo" });
      return { nota: previa, agregado: texto };
    }

    // Lo sumado a una nota de Contexto desde el diario: un cuadro por vez (`n.anotaciones`, igual que en las fichas), con
    // «↩ ver en el diario». `n.texto` queda para lo que se escribe a mano en la nota. `diario`: como en `anotarEn`.
    anotarEnContexto(idNota, { texto, diario }) {
      const n = this.notasContexto().find((x) => x.id === idNota);
      texto = String(texto || "").trim();
      if (!n || !texto) return null;
      const a = { id: U.nuevoId(), texto, escena: this.numeroEscena(), fecha: new Date().toISOString() };
      if (diario === "proximo") (this.porEnlazar = this.porEnlazar || []).push(a);
      else if (diario || this.ultimoDiarioId()) a.diario = diario || this.ultimoDiarioId();
      n.anotaciones = (n.anotaciones || []).concat(a);
      n.actualizada = a.fecha;
      this.cambio();
      return a;
    }

    editarAnotacionContexto(idNota, idAnot, texto) {
      const n = this.notasContexto().find((x) => x.id === idNota);
      const a = n && (n.anotaciones || []).find((x) => x.id === idAnot);
      texto = String(texto || "").trim();
      if (!a || !texto || texto === a.texto) return false;
      a.texto = texto;
      n.actualizada = new Date().toISOString();
      this.cambio();
      return true;
    }

    quitarAnotacionContexto(idNota, idAnot) {
      const n = this.notasContexto().find((x) => x.id === idNota);
      if (!n) return;
      n.anotaciones = (n.anotaciones || []).filter((x) => x.id !== idAnot);
      this.cambio();
    }

    // Todo el texto de una nota de Contexto: lo escrito a mano y lo sumado en cuadros (para etiquetas, búsqueda, Pistas…).
    // La nota de una escena no tiene Texto: el que tenga de antes (el resumen viejo) queda guardado pero no se usa.
    textoNota(n) {
      const deEscena = n && n.escena && this.notaDeEscena(n.escena) === n;
      return [n && !deEscena ? n.texto : ""].concat(((n && n.anotaciones) || []).map((a) => a.texto)).map((t) => String(t || "").trim()).filter(Boolean).join("\n");
    }

    editarContexto(id, cambios) {
      const n = this.notasContexto().find((x) => x.id === id);
      if (!n) return null;
      if (cambios.titulo !== undefined) n.titulo = String(cambios.titulo).trim();
      if (cambios.texto !== undefined) n.texto = String(cambios.texto);
      if (cambios.siempre) n.siempre = true; else if (cambios.siempre !== undefined) delete n.siempre;
      n.actualizada = new Date().toISOString();
      this.cambio();
      return n;
    }

    borrarContexto(id) {
      this.datos.contexto = this.notasContexto().filter((x) => x.id !== id);
      this.cambio();
    }

    // Sube (-1) o baja (+1) una nota en la lista.
    moverContexto(id, delta) {
      const l = this.notasContexto(), i = l.findIndex((x) => x.id === id), j = i + delta;
      if (i < 0 || j < 0 || j >= l.length) return;
      [l[i], l[j]] = [l[j], l[i]];
      this.cambio();
    }

    // ---- Preguntas ya respondidas ----

    recordarPregunta(texto, resultado, idDiario) {
      const clave = U.clavePregunta(texto);
      this.datos.preguntas = this.datos.preguntas.filter((p) => p.clave !== clave);
      this.datos.preguntas.push({ clave, texto, resultado, diario: idDiario, escena: this.numeroEscena() });
      this.cambio();
    }

    preguntaPrevia(texto) {
      const clave = U.clavePregunta(texto);
      return this.datos.preguntas.find((p) => p.clave === clave) || null;
    }
  }

  N.Partida = Partida;
})(Narrador);

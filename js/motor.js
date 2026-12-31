// Motor: tira tablas, ejecuta procedimientos y arma textos. No conoce ninguna herramienta:
// todo lo que hace lo dicen los paquetes (ver docs/formato-paquetes.md).
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const T = N.language.t;
  const U = N.utils;
  const E = N.expressions;
  const MAX_PASOS = 2000;
  const MAX_PROFUNDIDAD = 20;
  const MAX_RELANZAR = 30;
  const MAX_REPETIR = 50;

  class Motor {
    // contenido: resultado de N.paquetes.combinar
    // partida:   instancia de N.Partida
    // ui:        { preguntar(opciones) → Promise<valor> }
    constructor(contenido, partida, ui) {
      this.c = contenido;
      this.partida = partida;
      this.ui = ui || { preguntar: async () => null };
      if (partida && partida.usarContenido) { partida.planoDeValores = () => this.planoDeValores(); partida.usarContenido(contenido); }
    }

    // ---- Contexto de expresiones ----

    opciones() {
      const o = {};
      for (const [k, def] of Object.entries(this.c.opciones)) {
        const propio = this.partida.datos.opciones[k];
        o[k] = propio !== undefined ? propio : def.valor;
      }
      return o;
    }

    vistaEstado() {
      const e = {};
      for (const k of Object.keys(this.c.estado.valores)) e[k] = this.partida.value(k, this.c.estado.valores[k]);
      for (const k of Object.keys(this.c.estado.listas)) e[k] = this.partida.activeItems(k);
      return e;
    }

    nuevoContexto(entrada) {
      const motor = this;
      const ctx = { entrada: entrada || {} };
      Object.defineProperty(ctx, "estado", { get: () => motor.vistaEstado(), enumerable: true });
      Object.defineProperty(ctx, "opciones", { get: () => motor.opciones(), enumerable: true });
      Object.defineProperty(ctx, "escena", { get: () => motor.partida.escenaActual() || { numero: 0, abierta: false }, enumerable: true });
      // El plano de la mazmorra donde se va a colocar lo próximo (null si no hay): `plano.otras_salidas` = salidas sin explorar,
      // sin contar la que se está usando ahora. No es enumerable para que mirar las variables no cambie de mapa.
      Object.defineProperty(ctx, "plano", { get: () => motor.vistaPlano(), enumerable: false });
      // ¿Se está generando una mazmorra entera? (ahí no se le pregunta nada al jugador: las escaleras se siguen solas). No enumerable.
      Object.defineProperty(ctx, "generando", { get: () => !!motor.planoActual, enumerable: false });
      // Funciones que miran la partida (además de las de js/expresiones.js). No enumerable.
      // escalera_no_entra(sentido, largo, lado): por qué no entran ahí unas escaleras que suben o bajan («» si entran; ver
      // MZ.escaleraNoEntra). Sirve para volver a tirar un resultado con escaleras (`repetir_si`).
      Object.defineProperty(ctx, "__functions", { enumerable: false, value: {
        escalera_no_entra: (sentido, largo, lado) => {
          const datos = motor.partida && motor.partida.datos, mapa = N.mazmorra && datos ? motor.mapaMazmorra(false) : null;
          return mapa ? N.mazmorra.escaleraNoEntra(datos, mapa, String(sentido || ""), largo, String(lado || "")) : "";
        },
      } });
      // Último nombre mencionado de cada lista (ej. ultimo.lugares). Una tirada que viene de una intención trae en
      // `entrada.__ultimos` lo que dice su etiqueta (ej. «Sin PNJ» = null): eso manda mientras la tirada no nombre otro.
      const fijos = (entrada && entrada.__ultimos) || null;
      const base = Object.assign({}, motor.partida.datos.ultimos || {});
      Object.defineProperty(ctx, "ultimo", { get: () => {
        const ahora = motor.partida.datos.ultimos || {};
        if (!fijos) return ahora;
        const r = Object.assign({}, ahora);
        for (const [k, v] of Object.entries(fijos)) if (ahora[k] === base[k]) r[k] = v;
        return r;
      }, enumerable: true });
      // Dónde estás en el mapa de cada lista (el 📍), con un nombre que no se confunde con otro igual (ej. aqui.lugares).
      Object.defineProperty(ctx, "aqui", { get: () => {
        const r = {};
        for (const k of Object.keys(motor.c.estado.listas)) { const el = motor.partida.location(k); if (el) r[k] = motor.partida.uniqueName(k, el); }
        return r;
      }, enumerable: true });
      return ctx;
    }

    // El mapa de mazmorra donde se coloca: si lo último mencionado es una mazmorra con su mapa, ese (ver js/mazmorra.js).
    // El plano de la mazmorra donde se guardan sus valores (ej. cuántas salas tiene): el mismo donde se va a colocar lo
    // próximo, pero solo mira: no abre ninguno ni cambia el actual. Null si no hay (o si la última nombrada no tiene plano).
    planoDeValores() {
      const MZ = N.mazmorra, datos = this.partida && this.partida.datos;
      if (!MZ || !datos || !datos.mazmorras) return null;
      if (this.mapaFijo) return this.mapaFijo;
      const st = datos.mazmorras, act = st.mapas.length ? MZ.current(datos) : null;
      if (this.planoActual) return act;
      for (const [lista, nombre] of Object.entries(datos.ultimos || {})) {
        const el = this.partida.find(lista, nombre);
        if (!el) continue;
        const m = MZ.deLugar(datos, el, false);
        if (!m && !this.esMazmorra(lista, el)) continue;
        return st.visto === el.id || (m && act && act.base === m.id) ? act : m;
      }
      return act;
    }

    esMazmorra(lista, el) {
      const def = this.c.estado.listas[lista], cond = def && def.mapa && def.mapa.mazmorra;
      return !!cond && (cond.valores || []).includes(String((el.campos || {})[cond.campo] || ""));
    }

    mapaMazmorra(crear) {
      const MZ = N.mazmorra, datos = this.partida && this.partida.datos;
      if (!MZ || !datos) return null;
      if (this.mapaFijo) return this.mapaFijo;   // al generar el mapa: se dibuja en el plano de la mazmorra recién creada
      if (this.planoActual) return MZ.current(datos, !!crear);   // al generar una mazmorra entera: el plano actual (sigue a las escaleras)
      const listaDe = new Map();
      const mencionados = Object.entries(datos.ultimos || {}).map(([lista, nombre]) => { const el = this.partida.find(lista, nombre); if (el) listaDe.set(el, lista); return el; });
      MZ.sincronizar(datos, mencionados, (el) => this.esMazmorra(listaDe.get(el), el));
      return MZ.current(datos, !!crear);
    }

    vistaPlano() {
      const MZ = N.mazmorra, mapa = this.mapaMazmorra(false);
      if (!mapa) return null;
      const c = mapa.cursor, raiz = MZ.raiz(this.partida.datos, mapa) || mapa;
      return {
        nombre: mapa.nombre,
        // De qué mazmorra es (los otros niveles son mapas aparte, con otro nombre): el nombre del mapa de entrada y el id del
        // lugar al que está atado («» si todavía no se anotó). Sirve para leer datos de la ficha (ej. el tipo de mazmorra).
        raiz: raiz.nombre,
        lugar: raiz.lugar || "",
        // Lo que guardó el paso `colocar: nuevo` al abrir la mazmorra (`resumen`, y `datos`: ej. cuántas salas tiene).
        resumen: raiz.resumen || "",
        datos: Object.assign({}, raiz.datos || {}),
        salidas: mapa.salidas.length,
        // las de todos los niveles de la mazmorra (una escalera puede llevar a otro plano con puertas sin explorar)
        otras_salidas: MZ.levels(this.partida.datos, mapa).reduce((n, m) => n + m.salidas.filter((s) => !(m === mapa && s.x === c.x && s.y === c.y)).length, 0),
        salas: mapa.elementos.filter((e) => e.tipo === "sala").length,
        del_mapa: !!this.mapaFijo,   // ¿la está dibujando el generador del mapa? (no es una tirada del jugador)
        salas_total: MZ.contarSalas(this.partida.datos, mapa),   // en todos los niveles
        // ¿Hay unas escaleras sin cruzar (de la tirada anterior)? La próxima tirada las cruza.
        escalera_pendiente: !!MZ.escaleraPendiente(mapa),
      };
    }

    // Un elemento de lista con sus `campos` completos: los que no tiene toman el `defecto` que declara el paquete.
    conCampos(lista, el) {
      const def = this.c.estado.listas[lista];
      const campos = {};
      // (Un campo `relaciones` guarda { id → nivel }: sin dato vale {}, y su `defecto` es el de cada fila.)
      for (const [k, d] of Object.entries((def && def.campos) || {})) if (d.tipo === "relaciones") campos[k] = {}; else if (d.defecto !== undefined) campos[k] = d.defecto;
      // Lo que se deduce con `inferir` (ej. el largo de un marcador según su subtipo) gana sobre el `defecto`.
      for (const k of Object.keys((def && def.inferir) || {})) {
        const v = (el.campos || {})[k];
        if (v === undefined || v === null || v === "") { const x = N.paquetes.fieldValue(def, el.campos, k); if (x !== "") campos[k] = x; }
      }
      return Object.assign({}, el, { campos: Object.assign(campos, el.campos || {}) });
    }

    // Lo que dejan los pasos al correr (líneas, sugerencias, botones…), compartido con un procedimiento llamado desde otro.
    subSesion(sesion) {
      return { lineas: sesion.lineas, pasos: sesion.pasos, resultado: null, sugerencias: sesion.sugerencias, avisos: sesion.avisos, tiradas: sesion.tiradas,
        elegidos: sesion.elegidos, botones: sesion.botones, ofertas: sesion.ofertas, paquete: sesion.paquete, cerrandoEscena: sesion.cerrandoEscena };
    }

    // Corre otro procedimiento dentro de esta sesión, con `entrada` propia (lo usan el campo «barra» al llenarse y el cierre de escena).
    async correrAparte(id, entrada, sesion, prof, extra) {
      const sub = this.nuevoContexto(entrada);
      const ss = Object.assign(this.subSesion(sesion), extra || {});
      await this.correrId(id, sub, ss, prof + 1);
      sesion.pasos = ss.pasos;
      return ss.resultado;
    }

    // ---- Reformulaciones (reescribir el texto del jugador con reglas del paquete) ----

    // Aplica un conjunto de reglas. Devuelve null si el conjunto es `requerida` y ninguna regla coincide.
    reformular(texto, id) {
      const conjunto = this.c.reformulaciones[id];
      if (!conjunto) throw new Error(T("motor.no_existe_la_reformulacion", { id }));
      let t = String(texto);
      const reglas = conjunto.reglas || [];
      if (conjunto.modo === "todas") {
        for (const r of reglas) t = t.replace(expresionRegla(r, "g"), r.a || "");
      } else {
        const r = reglas.find((x) => expresionRegla(x, "").test(t));
        if (r) t = t.replace(expresionRegla(r, ""), r.a || "");
        else if (conjunto.requerida) return null;
      }
      t = t.replace(/\s+/g, " ").trim();
      if (conjunto.inicial === "minuscula" && !this.empiezaConNombre(t)) t = t.charAt(0).toLowerCase() + t.slice(1);
      return t || null;
    }

    // ¿El texto empieza con el nombre de algo de las listas? (Entonces no se pasa a minúscula.)
    empiezaConNombre(t) {
      for (const lista of Object.values(this.partida.datos.listas)) {
        for (const el of lista) {
          if (el.nombre && t.startsWith(el.nombre) && !/[\p{L}\p{N}]/u.test(t.charAt(el.nombre.length))) return true;
        }
      }
      return false;
    }

    // ---- Textos ----

    text(claveOPlantilla, ctx, profundidad) {
      profundidad = profundidad || 0;
      if (profundidad > 10) return "";
      const clave = E.interpolate(claveOPlantilla, ctx);
      const variantes = this.c.textos[clave];
      const plantilla = variantes ? variantes[U.random(variantes.length) - 1] : claveOPlantilla;
      return E.interpolate(plantilla, ctx, (k) => this.text(k, ctx, profundidad + 1));
    }

    // ---- Tablas ----

    // Tira en una tabla. `ejes` mapea id de eje → valor (id). Devuelve
    // { tabla, tirada, tiradas, entrada, celda, ejes: [{eje, valor}], linea }.
    // `quedarse` ("menor" o "mayor"): el dado se tira dos veces y vale el menor (o el mayor); la línea muestra las dos.
    tirarTabla(id, ejes, ctx, quedarse) {
      const t = this.c.tablas[id];
      if (!t) throw new Error(T("motor.no_existe_la_tabla", { id }));
      ctx = ctx || this.nuevoContexto();
      const tiradas = [];
      let res;
      for (let intento = 0; intento < MAX_RELANZAR; intento++) {
        res = t.tipo === "cruzada" ? this.tirarCruzada(t, ejes || {}, ctx, quedarse) : this.tirarSimple(t, quedarse);
        tiradas.push({ tirada: res.tirada, texto: res.entrada ? res.entrada.texto : "?", todas: res.todas, quedarse });
        const e = res.entrada;
        const relanzar = e && e.relanzar_si !== undefined && E.evaluate(e.relanzar_si, Object.assign(Object.create(null), { entrada: e, opciones: this.opciones() }));
        if (!relanzar) break;
      }
      res.tabla = t;
      res.tiradas = tiradas;
      res.linea = this.lineaTirada(res);
      return res;
    }

    // Tira el dado de la tabla; con `quedarse` lo tira dos veces y se queda con el menor o el mayor.
    dadoDeTabla(tirar, quedarse) {
      if (quedarse !== "menor" && quedarse !== "mayor") return { tirada: tirar() };
      const todas = [tirar(), tirar()];
      return { tirada: quedarse === "menor" ? Math.min(...todas) : Math.max(...todas), todas };
    }

    tirarSimple(t, quedarse) {
      if (t.dado === "pesos") {
        let pesos = t.entradas.map((e) => Number(e.peso) || 0);
        if (t.pesos_opcion) {
          const propios = this.opciones()[t.pesos_opcion];
          if (U.isObject(propios)) {
            const p2 = t.entradas.map((e, i) => (propios[e.id] !== undefined ? Math.max(0, Number(propios[e.id]) || 0) : pesos[i]));
            // Si la opción deja todo en 0, valen los pesos del paquete.
            if (p2.some((x) => x > 0)) pesos = p2;
          }
        }
        const total = pesos.reduce((a, b) => a + b, 0);
        const { tirada, todas } = this.dadoDeTabla(() => U.random(total), quedarse);
        let acum = 0;
        for (let i = 0; i < t.entradas.length; i++) {
          acum += pesos[i];
          if (tirada <= acum) return { tirada, todas, entrada: t.entradas[i], dadoTexto: "d" + total };
        }
        return { tirada, todas, entrada: null };
      }
      const { tirada, todas } = this.dadoDeTabla(() => U.rollDie(t.dado), quedarse);
      return { tirada, todas, entrada: buscarRango(t.entradas, tirada) };
    }

    // La celda de una tabla cruzada según los ejes (o su `de` / `defecto`): { elegidos, celda }.
    celdaCruzada(t, ejes, ctx) {
      const elegidos = [];
      for (const eje of t.ejes) {
        let v = ejes[eje.id];
        if ((v === undefined || v === null || v === "") && eje.de) v = E.evaluate(eje.de, ctx);
        if ((v === undefined || v === null || v === "") && eje.defecto !== undefined) v = eje.defecto;
        const valor = eje.valores.find((x) => x.id === String(v));
        if (!valor) throw new Error(T("motor.la_tabla_necesita_un_valor_valido", { nombre: t.nombre, texto: eje.texto, v }));
        elegidos.push({ eje, valor });
      }
      const celda = t.celdasN[elegidos.map((x) => x.valor.id).join("|")];
      if (!celda) throw new Error(T("motor.la_tabla_no_tiene_esa_celda", { nombre: t.nombre }));
      return { elegidos, celda };
    }

    // La entrada de una tabla (en la celda que dicen los ejes, si es cruzada) cuyo texto es ese, sin tirar: { entrada, ejes,
    // tabla, tiradas, linea }, o null si no hay ninguna así (o la tabla no tiene entradas con texto fijo).
    // Con `ultima`, la última entrada (la del número más alto) en vez de la que tiene ese texto.
    entradaConTexto(id, ejes, ctx, texto, ultima) {
      const t = this.c.tablas[id], k = U.normalizeText(texto === undefined || texto === null ? "" : String(texto));
      if (!t || (!k && !ultima)) return null;
      let lista = t.entradas, elegidos = null;
      if (t.tipo === "cruzada") { const c = this.celdaCruzada(t, ejes || {}, ctx || this.nuevoContexto()); elegidos = c.elegidos; lista = c.celda.modo === "rangos" ? c.celda.entradas : null; }
      const entrada = ultima ? (lista || [])[(lista || []).length - 1] : (lista || []).find((e) => e && U.normalizeText(String(e.texto || "")) === k);
      if (!entrada) return null;
      let s = t.nombre;
      if (elegidos && elegidos.length) s += " (" + elegidos.map((x) => (x.valor.numerico ? x.eje.texto + " " + x.valor.texto : x.valor.texto)).join(" · ") + ")";
      return { entrada, ejes: elegidos, tabla: t, tiradas: [], celda: null, linea: s + " → " + entrada.texto + (ultima ? " " + T("motor.lo_mas_alto_de_la_tabla") : " " + T("motor.ya_estaba_no_se_tira")) };
    }

    tirarCruzada(t, ejes, ctx, quedarse) {
      const { elegidos, celda } = this.celdaCruzada(t, ejes, ctx);
      const { tirada, todas } = this.dadoDeTabla(() => U.rollDie(t.dado), quedarse);
      let entrada = null;
      if (celda.modo === "rangos") {
        entrada = buscarRango(celda.entradas, tirada);
      } else {
        const c2 = Object.assign(Object.create(null), { tirada, celda: celda.valores, opciones: this.opciones() });
        entrada = t.resultados.find((r) => r.si === undefined || E.evaluate(r.si, c2)) || null;
      }
      const res = { tirada, todas, entrada, ejes: elegidos, celda: celda.valores || null };
      if (t.detalle) res.detalle = E.interpolate(t.detalle, Object.assign(Object.create(null), { tirada, celda: celda.valores }));
      return res;
    }

    lineaTirada(r) {
      const t = r.tabla;
      let s = t.nombre;
      if (r.ejes && r.ejes.length) {
        s += " (" + r.ejes.map((x) => (x.valor.numerico ? x.eje.texto + " " + x.valor.texto : x.valor.texto)).join(" · ") + ")";
      }
      const dado = r.dadoTexto || t.dado;
      // Con dos tiradas («quedarse»): «7 y 15, el menor: 7».
      const num = (x) => (x.todas ? x.todas.join(" " + T("motor.y") + " ") + ", " + (x.quedarse === "mayor" ? T("motor.el_mayor") : T("motor.el_menor")) + ": " + x.tirada : String(x.tirada));
      const tiradas = r.tiradas.map((x, i) => (i < r.tiradas.length - 1 ? T("motor.se_vuelve_a_tirar", { num: num(x), texto: x.texto, x: (x.motivo ? ": " + x.motivo : "") }) : num(x))).join(" → ");
      s += " · " + dado + ": " + tiradas;
      if (r.detalle) s += " (" + r.detalle + ")";
      s += " → " + (r.entrada ? r.entrada.texto : T("motor.sin_resultado"));
      return s;
    }

    // ---- Procedimientos ----

    // Ejecuta un procedimiento o, si `id` es una tabla, una tirada en ella (o el `procedimiento`
    // propio de la tabla, con la variable `tabla`). Devuelve { lineas, resultado, vars, sugerencias }.
    async ejecutar(id, entrada) {
      const ctx = this.nuevoContexto(entrada);
      // `entrada.__conservados`: lo que la vez anterior dejó guardado con `conservar_al_repetir` («Tirar de nuevo» lo mantiene).
      const sesion = { lineas: [], pasos: 0, resultado: null, sugerencias: [], avisos: [], tiradas: [], elegidos: [], botones: [], ofertas: [],
        previos: (entrada && entrada.__conservados) || null, conservados: {}, vistos: {} };
      this.cerrarNota();
      try { await this.correrId(id, ctx, sesion, 0); }
      finally { this.cerrarNota(); }
      // `tiradas` y `elegidos`: el rastro de lo que salió (qué tabla, qué resultado, qué elemento de una lista). Lo usan las «Pistas» del diario.
      return { lineas: sesion.lineas, resultado: sesion.resultado, vars: ctx, sugerencias: sesion.sugerencias, avisos: sesion.avisos, tiradas: sesion.tiradas, elegidos: sesion.elegidos, botones: sesion.botones, ofertas: sesion.ofertas,
        conservados: Object.keys(sesion.conservados).length ? sesion.conservados : null };
    }

    // Lo que sale narrado después de dibujar algo en el plano de la mazmorra (contenido de la sala, detalles, entrada…) queda
    // como `notas` de ese elemento (o del plano, para la entrada), así el plano lo muestra al elegirlo. `marcarNota` anota
    // dónde empieza; `cerrarNota` junta las líneas narradas desde ahí (se cierra al dibujar otra cosa o al terminar la tirada).
    // Hay una pila: algo que se dibuja más adentro (una sala que sale del `luego` de un pasillo) no se queda con lo que el pasillo
    // cuenta después, ya de vuelta en sus propios pasos (ej. su contenido): al volver a ese nivel se retoma la nota del pasillo.
    marcarNota(objeto, lineas, prof) {
      const pila = this._notas = this._notas || [];
      while (pila.length && pila[pila.length - 1].prof >= prof) this.cerrarUna(pila.pop());
      const arriba = pila[pila.length - 1];
      if (arriba) { this.juntarNota(arriba, lineas.length); arriba.desde = null; }
      pila.push({ objeto, lineas, desde: lineas.length, prof, textos: [] });
    }
    juntarNota(n, hasta) {
      if (n.desde === null) return;
      for (const l of n.lineas.slice(n.desde, hasta)) if (l.tipo === "narrado" && l.texto && !(this._propias && this._propias.has(l))) n.textos.push(String(l.texto).trim());
    }
    cerrarUna(n) {
      this.juntarNota(n, n.lineas.length);
      if (n.textos.length) n.objeto.notas = n.textos; else delete n.objeto.notas;
    }
    // Al empezar un paso a menor profundidad, lo dibujado más adentro ya terminó.
    subirNota(prof, lineas) {
      const pila = this._notas;
      if (!pila || !pila.length) return;
      while (pila.length && pila[pila.length - 1].prof > prof) this.cerrarUna(pila.pop());
      const arriba = pila[pila.length - 1];
      if (arriba && arriba.desde === null) arriba.desde = lineas.length;
    }
    cerrarNota() { const pila = this._notas || []; while (pila.length) this.cerrarUna(pila.pop()); }

    async correrId(id, ctx, sesion, prof) {
      if (this.c.procedimientos[id]) {
        // De qué paquete es lo que corre: los botones que deje con una `intencion` usan la de ese paquete.
        const antes = sesion.paquete;
        sesion.paquete = this.c.procedimientos[id].paquete;
        try { await this.correrPasos(this.c.procedimientos[id].pasos || [], ctx, sesion, prof); }
        finally { sesion.paquete = antes; }
      } else if (this.c.tablas[id]) {
        const propio = this.c.procedimientos[this.c.tablas[id].procedimiento];
        if (propio) {
          // Ej. las tablas de Palabras por tema: pedirlas por nombre tira dos veces.
          ctx.tabla = id;
          await this.correrPasos(propio.pasos || [], ctx, sesion, prof);
        } else {
          await this.correrPasos([{ tirar: id, guardar: "resultado" }], ctx, sesion, prof);
          sesion.resultado = ctx.resultado;
        }
      } else {
        throw new Error(T("motor.no_existe_el_procedimiento_ni_la", { id }));
      }
    }

    async correrPasos(pasos, ctx, sesion, prof) {
      if (prof > MAX_PROFUNDIDAD) throw new Error(T("motor.demasiados_procedimientos_anidados"));
      for (const p of pasos) {
        if (++sesion.pasos > MAX_PASOS) throw new Error(T("motor.el_procedimiento_no_termina_demasiados"));
        await this.correrPaso(p, ctx, sesion, prof);
      }
    }

    async correrPaso(p, ctx, sesion, prof) {
      // `extra`: datos de más para la línea (ej. `tabla`, el id de la tabla en la que se tiró, para abrirla desde el diario).
      const linea = (tipo, texto, extra) => { if (texto) sesion.lineas.push(Object.assign({ tipo, texto }, extra || {})); };
      const guardar = (v) => { if (p.guardar) ctx[p.guardar] = v; };
      this.subirNota(prof, sesion.lineas);

      if (p.si !== undefined) {
        const rama = E.evaluate(p.si, ctx) ? p.entonces : p.sino;
        await this.correrPasos(rama || [], ctx, sesion, prof);
        return;
      }

      // Repite los pasos n veces; `vuelta` (1, 2, …) dice cuál va.
      if (p.repetir !== undefined) {
        const n = Math.min(MAX_REPETIR, Math.max(0, Math.floor(Number(E.evaluate(p.repetir, ctx)) || 0)));
        for (let i = 1; i <= n; i++) {
          ctx[p.variable || "vuelta"] = i;
          await this.correrPasos(p.pasos || [], ctx, sesion, prof + 1);
        }
        return;
      }

      if (p.tirar !== undefined) {
        const id = E.interpolate(p.tirar, ctx);
        const ejes = {};
        for (const [k, ex] of Object.entries(p.ejes || {})) ejes[k] = E.evaluate(ex, ctx);
        // `conservar_al_repetir`: si la condición (que ve lo que salió) se cumple, «Tirar de nuevo» no vuelve a tirar en esta tabla:
        // usa lo mismo (ej. «Buscar lugar»: si ya lo encontraste, solo se vuelven a tirar sus datos). Cada vez que el paso corre
        // tiene su clave (tabla, nombre con que se guarda y cuántas veces corrió), así un paso repetido no se confunde.
        // `boton_repetir` / `ayuda_repetir`: el texto del botón (y lo que dice al pasar el cursor) cuando se mantiene algo.
        let clave = null;
        const conBoton = (x) => Object.assign({}, x, { boton: p.boton_repetir ? E.interpolate(p.boton_repetir, ctx) : undefined, ayuda: p.ayuda_repetir ? E.interpolate(p.ayuda_repetir, ctx) : undefined });
        if (p.conservar_al_repetir) {
          const base = id + "|" + (p.guardar || "");
          sesion.vistos[base] = (sesion.vistos[base] || 0) + 1;
          clave = base + "|" + sesion.vistos[base];
          const previo = sesion.previos && sesion.previos[clave];
          if (previo && previo.valor) {
            guardar(previo.valor);
            sesion.conservados[clave] = conBoton(previo);
            if (!p.silencioso) linea("mecanico", T("motor.se_mantiene", { linea: previo.linea }), { tabla: id });
            if (previo.rastro) sesion.tiradas.push(previo.rastro);
            if (p.narrar) {
              const rotulo = this.c.tablas[id] && this.c.tablas[id].rotulo;
              linea("narrado", (p.narrar === true ? (rotulo ? rotulo + ": " : "") + previo.valor.texto : this.text(p.narrar, ctx)).trim());
            }
            if (previo.valor.luego && !p.sin_luego) await this.correrPasos(previo.valor.luego, ctx, sesion, prof + 1);
            return;
          }
        }
        // `usar`: un texto (expresión) de una entrada de la tabla que ya salió antes (ej. el tamaño de la mazmorra, tirado al
        // crearla): si la tabla (en esa celda) tiene una entrada con ese texto, se usa esa sin tirar (queda con `usado: true`);
        // si no (vacío o no coincide), se tira como siempre.
        // `repetir_si`: se vuelve a tirar mientras la condición (que ya ve el resultado guardado) sea verdadera.
        let r, valor, tiradas = [];
        // `usar_ultima` (expresión): si es verdadera, usa la última entrada (la más alta) sin tirar.
        const ultima = p.usar_ultima !== undefined && !!E.evaluate(String(p.usar_ultima), ctx);
        const fijo = ultima ? this.entradaConTexto(id, ejes, ctx, "", true) : p.usar !== undefined ? this.entradaConTexto(id, ejes, ctx, E.evaluate(String(p.usar), ctx)) : null;
        // `solo_usar`: si no hay ninguna así, no tira (guarda null) y el procedimiento sigue.
        if (p.solo_usar && !fijo) { guardar(null); return; }
        if (fijo) {
          r = fijo;
          valor = Object.assign({}, r.entrada, { tabla: id, celda: null, detalle: null, usado: true });
          if (r.ejes) valor.ejes = Object.fromEntries(r.ejes.map((x) => [x.eje.id, x.valor.texto]));
          guardar(valor);
        }
        else for (let intento = 0; intento < MAX_RELANZAR; intento++) {
          r = this.tirarTabla(id, ejes, ctx, p.quedarse);
          valor = Object.assign({}, r.entrada || {}, { tirada: r.tirada, tabla: id, celda: r.celda, detalle: r.detalle || null });
          if (r.ejes) valor.ejes = Object.fromEntries(r.ejes.map((x) => [x.eje.id, x.valor.texto]));
          guardar(valor);
          if (!p.repetir_si || !E.evaluate(p.repetir_si, ctx)) break;
          if (p.motivo && r.tiradas.length) r.tiradas[r.tiradas.length - 1].motivo = E.interpolate(p.motivo, ctx);
          tiradas = tiradas.concat(r.tiradas);
        }
        if (tiradas.length) { r.tiradas = tiradas.concat(r.tiradas); r.linea = this.lineaTirada(r); }
        if (!p.silencioso) linea("mecanico", r.linea, { tabla: id });
        if (r.entrada) {
          const td = this.c.tablas[id] || {};
          sesion.tiradas.push({ tabla: id, tablaNombre: td.nombre || id, cruzada: td.tipo === "cruzada", palabras: !!td.palabras,
            id: String(r.entrada.id === undefined ? "" : r.entrada.id), texto: String(r.entrada.texto === undefined ? "" : r.entrada.texto), nota: String(r.entrada.nota || "") });
        }
        if (clave && r.entrada && E.evaluate(p.conservar_al_repetir, ctx))
          sesion.conservados[clave] = conBoton({ valor: U.clone(valor), linea: r.linea, rastro: sesion.tiradas[sesion.tiradas.length - 1] });
        // `narrar`: además de la tirada, dice lo que salió (true = el texto del resultado, con el `rotulo` de la tabla si lo tiene;
        // o una plantilla / clave de texto que ve lo guardado).
        if (p.narrar && r.entrada) {
          const rotulo = this.c.tablas[id] && this.c.tablas[id].rotulo;
          linea("narrado", (p.narrar === true ? (rotulo ? rotulo + ": " : "") + r.entrada.texto : this.text(p.narrar, ctx)).trim());
        }
        // `sin_luego`: no encadena todavía lo que dice el resultado; se corre después con el paso `seguir`.
        if (r.entrada && r.entrada.luego && !p.sin_luego) await this.correrPasos(r.entrada.luego, ctx, sesion, prof + 1);
        return;
      }

      // Corre lo que encadena un resultado guardado con `sin_luego` (ej. después de haber contado lo que ya se sabe de él).
      if (p.seguir !== undefined) {
        const v = ctx[p.seguir];
        if (v && v.luego) await this.correrPasos(v.luego, ctx, sesion, prof + 1);
        return;
      }

      if (p.dado !== undefined) {
        // `repetir_si`: se vuelve a tirar mientras la condición (que ya ve lo guardado) sea verdadera; `motivo` dice por qué.
        const dado = E.interpolate(p.dado, ctx);
        const descartadas = [];
        // El dado puede ser una expresión («1d7+2d4+3»). Con `detalle`, o si no es un único dado, la línea muestra cada tirada.
        let t, r, titulo = dado;
        const ver = (x) => (p.detalle || !x.simple ? x.detalle + (x.detalle === String(x.total) ? "" : " = " + x.total) : String(x.total));
        for (let intento = 0; intento < MAX_RELANZAR; intento++) {
          r = U.rollExpression(dado);
          t = r.total;
          if (p.detalle || !r.simple) titulo = r.texto;
          guardar(t);
          if (!p.repetir_si || !E.evaluate(p.repetir_si, ctx)) break;
          descartadas.push(T("motor.se_vuelve_a_tirar_2", { ver: ver(r), x: (p.motivo ? ": " + E.interpolate(p.motivo, ctx) : "") }));
        }
        if (!p.silencioso) linea("mecanico", (p.texto ? E.interpolate(p.texto, ctx) + " · " : "") + titulo + ": " + descartadas.concat([ver(r)]).join(" → "));
        return;
      }

      if (p.elegir !== undefined) {
        const lista = E.interpolate(p.elegir, ctx);
        // Con `"tachados": true` entran también los tachados (ej. «Alguien vuelve» de Aventuras, con `"filtro": "el.cerrado"`).
        let activos = p.tachados ? this.partida.list(lista) : this.partida.activeItems(lista);
        // Con `filtro` (expresión con `el`, el elemento con sus campos completos) solo entran los que lo cumplen
        // (ej. de los Marcadores de progreso, solo los Hilos).
        if (p.filtro !== undefined) {
          const antes = ctx.el;
          activos = activos.filter((it) => { ctx.el = this.conCampos(lista, it); try { return !!E.evaluate(p.filtro, ctx); } catch (e) { return false; } });
          ctx.el = antes;
        }
        const def = this.c.estado.listas[lista] || { texto: lista };
        if (!activos.length) {
          guardar(null);
          await this.correrPasos(p.si_vacia || [], ctx, sesion, prof + 1);
          return;
        }
        const n = U.random(activos.length);
        const elegido = activos[n - 1];
        if (!p.silencioso) linea("mecanico", T("motor.al_azar_d", { x: (p.texto ? E.interpolate(p.texto, ctx) : def.texto), nActivos: activos.length, n, nombre: elegido.nombre }));
        sesion.elegidos.push({ lista, id: elegido.id, nombre: elegido.nombre });
        guardar(this.conCampos(lista, elegido));
        return;
      }

      // Busca por nombre en una lista (ej. para leer la relación guardada de un PNJ). Guarda null si no está.
      // Con `id` (una expresión que da el id de un elemento, ej. lo que devolvió una pregunta con `opciones_de`) busca por id.
      if (p.buscar !== undefined) {
        const lista = E.interpolate(p.buscar, ctx);
        let el = null;
        if (p.id !== undefined) {
          const id = String(E.evaluate(p.id, ctx) || "");
          el = id ? this.partida.list(lista).find((x) => x.id === id) || null : null;
        } else {
          const nombre = E.interpolate(p.nombre || "", ctx).trim();
          el = nombre ? this.partida.find(lista, nombre) : null;
        }
        // Con `subir` y `hasta` (ej. "dentro" y "tamano"): de una posada, sube al pueblo donde está.
        if (el && p.subir && p.hasta) el = this.partida.raise(lista, el, p.subir, p.hasta);
        guardar(el ? this.conCampos(lista, el) : null);
        return;
      }

      // Te ubica en un elemento de una lista con mapa (el 📍, como «Moverme acá»): `de` es una expresión que da el
      // elemento (de un `buscar`). Lo hace la interfaz (revela las vecinas, agranda el mapa); sin interfaz, solo lo recuerda.
      if (p.ubicar !== undefined) {
        const lista = E.interpolate(p.ubicar, ctx);
        const ref = E.evaluate(p.de, ctx);
        const real = ref && ref.id ? this.partida.list(lista).find((x) => x.id === ref.id) : null;
        if (real) {
          if (this.ui.ubicar) await this.ui.ubicar(lista, real);
          else { const m = (this.partida.datos.mapas = this.partida.datos.mapas || {}); m[lista] = Object.assign({}, m[lista], { aquiId: real.id }); }
        }
        return;
      }

      // Cuánto entra en un elemento (ej. los puntos de interés de un asentamiento): `def.capacidad` de la lista declara de qué
      // campo sale el máximo. `de` es una expresión que da el elemento (de un `buscar`). Guarda { max, usados, libres, llena,
      // ocupados } (los ocupados, con sus campos), o null si el elemento no existe o todavía no tiene el dato del que sale el máximo.
      if (p.capacidad !== undefined) {
        const lista = E.interpolate(p.capacidad, ctx);
        const ref = E.evaluate(p.de, ctx);
        const real = ref && ref.id ? this.partida.list(lista).find((x) => x.id === ref.id) : null;
        const cap = real ? this.partida.capacidad(lista, real, this.c.estado.listas[lista]) : null;
        guardar(cap ? { max: cap.max, usados: cap.usados, libres: cap.libres, llena: cap.llena, ocupados: cap.ocupados.map((x) => this.conCampos(lista, x)) } : null);
        return;
      }

      // Cambia un elemento que ya existe: `nombre` (si no está vacío), `campos` (expresiones; lo que da null no se toca),
      // `notas` (se suman en un cuadro aparte de la ficha, con «↩ ver en el diario») y `cerrado` (expresión; true lo tacha, false lo reabre). No hace nada si el elemento no está.
      if (p.actualizar !== undefined) {
        const lista = E.interpolate(p.actualizar, ctx);
        const ref = E.evaluate(p.elemento, ctx);
        const real = ref && ref.id ? this.partida.list(lista).find((x) => x.id === ref.id) : null;
        if (!real) return;
        const cambios = {};
        const nombre = p.nombre !== undefined ? E.interpolate(p.nombre, ctx).trim() : "";
        if (nombre && nombre !== real.nombre) cambios.nombre = nombre;
        if (p.campos) {
          const campos = Object.assign({}, real.campos);
          for (const [k, ex] of Object.entries(p.campos)) { const v = E.evaluate(ex, ctx); if (v !== null && v !== undefined) campos[k] = v; }
          cambios.campos = campos;
        }
        // `reemplazar_notas`: { de, por } (plantillas): cambia ese texto exacto de las notas de la ficha, si está.
        if (p.reemplazar_notas) {
          const de = E.interpolate(p.reemplazar_notas.de, ctx), nn = String(real.notas || ""), i = de ? nn.indexOf(de) : -1;
          if (i >= 0) cambios.notas = nn.slice(0, i) + E.interpolate(p.reemplazar_notas.por, ctx) + nn.slice(i + de.length);
        }
        const notas = p.notas !== undefined ? E.interpolate(p.notas, ctx).trim() : "";
        // Las notas sumadas van en un cuadro aparte de la ficha, enlazado a la tirada que las escribió.
        // Con `en_diario: true`, la nota se ve además en el mensaje del diario («Nota de …», como una nota sugerida ya aceptada).
        if (notas && this.partida.anotarEn(lista, real.id, { texto: notas, diario: "proximo" }) && p.en_diario) {
          sesion.sugerencias.push({ tipo: "nota-en", lista, id: real.id, nombre: real.nombre, texto: notas, estado: "anotada" });
        }
        if (p.cerrado !== undefined) cambios.cerrado = !!E.evaluate(p.cerrado, ctx);
        const def = this.c.estado.listas[lista] || { texto: lista };
        // Si era el último nombrado de su lista (dónde estás), sigue siéndolo con el nombre nuevo.
        const eraElUltimo = cambios.nombre && (this.partida.last(lista) || {}).id === real.id;
        const viejo = real.nombre;
        this.partida.editar(lista, real.id, cambios);
        if (eraElUltimo) this.partida.mencionar(lista, cambios.nombre, real.id);
        if (!p.silencioso) linea("mecanico", def.texto + ": " + (cambios.nombre ? viejo + " → " + cambios.nombre : real.nombre) + (cambios.cerrado === true ? " " + T("motor.liberado") : cambios.cerrado === false ? " " + T("motor.reabierto") : " " + T("motor.actualizado")));
        guardar(this.conCampos(lista, real));
        return;
      }

      // Mueve un campo «barra» (ej. el avance de un hilo, un reloj): `cuanto` suma (o resta) y `valor` lo fija; siempre queda
      // entre 0 y el máximo de la barra. Si llega al máximo y el campo declara `al_llenarse`, corre ese procedimiento con
      // `entrada.lista`, `entrada.id`, `entrada.nombre`, `entrada.antes`, `entrada.ahora` y `entrada.max`.
      // Guarda { antes, ahora, max, lleno }, o null si el elemento no existe.
      if (p.avanzar !== undefined) {
        const lista = E.interpolate(p.avanzar, ctx);
        const ref = E.evaluate(p.elemento, ctx);
        const real = ref && ref.id ? this.partida.list(lista).find((x) => x.id === ref.id) : null;
        // `campo` (opcional, con {…}): qué barra mover si la lista tiene más de una; vacío = la primera.
        const ck = (p.campo ? E.interpolate(p.campo, ctx).trim() : "") || N.campoBarra(this.c, lista);
        const cd = ck && ((this.c.estado.listas[lista] || {}).campos || {})[ck];
        if (!real || !cd || cd.tipo !== "barra") { guardar(null); return; }
        const b = N.barra(this.c, lista, real, ck);
        const pedido = p.valor !== undefined ? Number(E.evaluate(p.valor, ctx)) : b.valor + Number(E.evaluate(p.cuanto === undefined ? "1" : p.cuanto, ctx));
        const ahora = Math.max(0, Math.min(b.max, Math.round(Number.isFinite(pedido) ? pedido : b.valor)));
        this.partida.editar(lista, real.id, { campos: Object.assign({}, real.campos, { [ck]: ahora }) });
        const def = this.c.estado.listas[lista] || { texto: lista };
        // En una lista con `agrupar` (ej. Marcadores de progreso) la línea dice el grupo del elemento («Reloj · …»).
        const grupo = def.agrupar ? ((((def.campos || {})[def.agrupar] || {}).valores) || []).find((v) => v && typeof v === "object" && String(v.id) === N.paquetes.fieldValue(def, real.campos, def.agrupar)) : null;
        if (!p.silencioso) linea("mecanico", T("motor.de", { x: (grupo ? grupo.texto || grupo.id : def.texto || lista), nombre: real.nombre, x2: (N.rotuloBarra(this.c, lista, real, ck) || cd.texto || ck), valor: b.valor, ahora, max: b.max }));
        const r = { antes: b.valor, ahora, max: b.max, lleno: ahora >= b.max };
        guardar(r);
        if (r.lleno && b.valor < b.max && cd.al_llenarse && this.c.procedimientos[cd.al_llenarse]) {
          await this.correrAparte(cd.al_llenarse, { lista, id: real.id, nombre: real.nombre, campo: ck, antes: r.antes, ahora, max: b.max }, sesion, prof);
        }
        return;
      }

      // Corre los pasos una vez por cada elemento sin tachar de una lista (con sus campos completos, en `el` o en `variable`),
      // si cumple `filtro`. Ej. tirar si avanza cada reloj al cerrar una escena.
      if (p.para_cada !== undefined) {
        const lista = E.interpolate(p.para_cada, ctx);
        const v = p.variable || "el", antes = ctx[v];
        for (const it of this.partida.activeItems(lista).slice(0, 200)) {
          ctx[v] = this.conCampos(lista, it);
          if (p.filtro !== undefined && !E.evaluate(p.filtro, ctx)) continue;
          await this.correrPasos(p.pasos || [], ctx, sesion, prof + 1);
        }
        ctx[v] = antes;
        return;
      }

      if (p.fijar !== undefined) {
        const v = E.evaluate(p.valor, ctx);
        if (p.fijar.startsWith("estado.")) {
          const k = p.fijar.slice(7);
          const def = this.c.estado.valores[k];
          if (!def) throw new Error(T("motor.no_existe_el_valor_de_estado", { k }));
          const antes = this.partida.value(k, def);
          const ahora = this.partida.fijarValor(k, v, def);
          if (!p.silencioso && antes !== ahora) linea("mecanico", (def.texto || k) + ": " + antes + " → " + ahora);
        } else {
          ctx[p.fijar] = v;
        }
        return;
      }

      if (p.agregar !== undefined) {
        const lista = E.interpolate(p.agregar, ctx);
        const nombre = E.interpolate(p.nombre || "", ctx).trim();
        if (!nombre) return;
        // `campos`: expresiones, como en `sugerir`. `mencionar: true`: queda como el último mencionado de su lista.
        const campos = {};
        for (const [k, ex] of Object.entries(p.campos || {})) { const v = E.evaluate(ex, ctx); if (v !== null && v !== undefined && v !== "") campos[k] = v; }
        const el = this.partida.add(lista, { nombre, notas: E.interpolate(p.notas || "", ctx), campos, diario: "proximo" });
        if (p.mencionar) this.partida.mencionar(lista, this.partida.uniqueName(lista, el), el.id);
        const def = this.c.estado.listas[lista] || { texto: lista };
        if (!p.silencioso) linea("mecanico", T("motor.agregado_a", { texto: def.texto, nombre }));
        guardar(el);
        return;
      }

      // Pide mostrar un aviso de ayuda del paquete (ayuda.sugerencias con `cuando.evento` igual a este nombre). No deja línea en el registro.
      if (p.ayuda_evento !== undefined) {
        const nombre = E.interpolate(p.ayuda_evento, ctx).trim();
        if (nombre) sesion.avisos.push(nombre);
        return;
      }

      // Botones debajo del resultado en el diario: cada uno lanza una intención o un procedimiento con esos parámetros
      // (expresiones, evaluadas ahora). `por_eje: "tabla.eje"` + `parametro` arma un botón por cada valor de ese eje.
      // Con `clave` (expresión), solo la última entrada del diario con esa clave muestra sus botones; una lista vacía los apaga.
      if (p.botones !== undefined) {
        const botones = [];
        // `para_cada` en un botón: uno por cada elemento sin tachar de esa lista (en `el`, o en `variable`), con su `si`.
        const lista0 = [];
        for (const b of [].concat(p.botones || [])) {
          if (!b || b.para_cada === undefined) { lista0.push({ b }); continue; }
          const l = E.interpolate(b.para_cada, ctx);
          for (const it of this.partida.activeItems(l).slice(0, 100)) lista0.push({ b, v: b.variable || "el", el: this.conCampos(l, it) });
        }
        for (const { b, v: vc, el: elCada } of lista0) {
          const previo = vc ? ctx[vc] : undefined;
          if (vc) ctx[vc] = elCada;
          try {
            if (b.si !== undefined && !E.evaluate(b.si, ctx)) continue;
            const params = {};
            for (const [k, ex] of Object.entries(b.parametros || {})) params[k] = E.evaluate(ex, ctx);
            // Los parámetros de mención (ej. el conflicto, el PNJ) guardan también el id del elemento: al apretar el botón,
            // la interfaz usa su nombre de ese momento (así un elemento renombrado se sigue encontrando).
            const refs = {};
            const intencion = b.intencion ? N.interpreter.find(this.c, b.intencion, sesion.paquete) : null;
            for (const [k, def] of Object.entries((intencion && intencion.parametros) || {})) {
              if (!def.mencion || !params[k]) continue;
              const lista = Object.keys(this.c.estado.listas).find((l) => this.c.estado.listas[l].mencion === def.mencion);
              const el = lista ? this.partida.find(lista, String(params[k])) : null;
              if (el) refs[k] = { lista, id: el.id };
            }
            const base = { intencion: b.intencion || undefined, paquete: b.intencion ? sesion.paquete : undefined, procedimiento: b.procedimiento || undefined, descripcion: b.descripcion ? E.interpolate(b.descripcion, ctx) : undefined,
              refs: Object.keys(refs).length ? refs : undefined };
            if (b.por_eje) {
              const [t, idEje] = String(b.por_eje).split(".");
              const eje = this.c.tablas[t] && this.c.tablas[t].ejes ? this.c.tablas[t].ejes.find((x) => x.id === idEje) : null;
              if (!eje) throw new Error(T("motor.paso_botones_no_existe_el_eje", { por_eje: b.por_eje }));
              for (const v of eje.valores) {
                botones.push(Object.assign({}, base, { texto: v.texto, atajo: [].concat(v.atajo || [])[0] || undefined,
                  parametros: Object.assign({}, params, { [b.parametro || idEje]: v.id }) }));
              }
            } else botones.push(Object.assign({}, base, { texto: E.interpolate(b.texto || "", ctx), parametros: params }));
          } finally { if (vc) ctx[vc] = previo; }
        }
        const grupo = { titulo: p.titulo ? E.interpolate(p.titulo, ctx) : "", clave: p.clave !== undefined ? String(E.evaluate(p.clave, ctx)) : null, botones };
        // `plegado: true`: la interfaz lo muestra cerrado, como un botón con el `titulo` al lado de «Pistas»; al abrirlo se ve
        // `explicacion` (clave de texto o plantilla) y los botones. Sirve para ayudas que no siempre hacen falta (ej. una regla opcional).
        if (p.plegado) { grupo.plegado = true; grupo.explicacion = p.explicacion ? this.text(p.explicacion, ctx).trim() : ""; }
        // `con_texto`: un cuadro de texto opcional junto a los botones (el valor es lo que dice adentro, ej. «¿Qué intentás?»).
        // Lo escrito queda como el texto del jugador de la tirada que lanza el botón, arriba del resultado.
        if (p.con_texto) grupo.con_texto = E.interpolate(String(p.con_texto), ctx);
        sesion.botones.push(grupo);
        return;
      }

      // Suma otra tirada que el jugador elige antes de ver el resultado (la interfaz lo retiene hasta que aprieta «Tirar»): ej. «¿Pasa algo?»
      // con la probabilidad sugerida ya elegida, que cambia si hace falta (o no la hace). `parametros`: expresiones, evaluadas ahora.
      // `aviso`: clave de texto o plantilla que acompaña la elección. Si en la misma tirada se ofrece dos veces la misma intención
      // (ej. un pasillo que lleva a una sala), queda la última.
      if (p.ofrecer !== undefined) {
        const intencion = E.interpolate(p.ofrecer, ctx);
        const parametros = {};
        for (const [k, ex] of Object.entries(p.parametros || {})) {
          const v = E.evaluate(ex, ctx);
          if (v !== undefined && v !== null && v !== "") parametros[k] = v;
        }
        const oferta = { intencion, paquete: sesion.paquete, parametros, aviso: p.aviso ? this.text(p.aviso, ctx).trim() : "" };
        const i = sesion.ofertas.findIndex((o) => o.intencion === intencion);
        if (i >= 0) sesion.ofertas.splice(i, 1);
        sesion.ofertas.push(oferta);
        return;
      }

      // Propone anotar algo en una lista; el jugador lo acepta (y le pone nombre) con un clic.
      if (p.sugerir !== undefined) {
        const lista = E.interpolate(p.sugerir, ctx);
        const nombre = E.interpolate(p.nombre || "", ctx).trim();
        // `sobre`: un elemento que ya existe (ej. la casilla donde estás). «Anotar» no crea uno nuevo: le pone ese nombre,
        // esos campos y esas notas al elemento (así una casilla de terreno pasa a ser una aldea con nombre).
        const sobre = p.sobre ? E.evaluate(p.sobre, ctx) : null;
        const idSobre = sobre && typeof sobre === "object" && sobre.id && this.partida.list(lista).some((x) => x.id === sobre.id) ? sobre.id : null;
        if (!idSobre && nombre && this.partida.find(lista, nombre)) return;
        const s = { lista, nombre, notas: E.interpolate(p.notas || "", ctx).trim() };
        if (idSobre) {
          s.id = idSobre;
          // `vaciar`: campos del elemento que «Anotar» deja en blanco (ej. el detalle del rasgo anterior, si el rasgo se reemplaza).
          const vac = [].concat(p.vaciar || []).join(",").split(",").map((x) => x.trim()).filter(Boolean);
          if (vac.length) s.vaciar = vac;
        }
        // `aviso`: una aclaración que se ve al lado de «Anotar» (ej. «si no la anotás, no aparece en el mapa»).
        if (p.aviso) s.aviso = E.interpolate(p.aviso, ctx).trim();
        // `pregunta`: lo que dice la propuesta en lugar de «¿Anotar en …?» / «¿Completar …?» (ej. «¿Anotar el rasgo «Pantano» en la casilla -0101?»).
        if (p.pregunta) s.pregunta = E.interpolate(p.pregunta, ctx).trim();
        if (p.campos) {
          s.campos = {};
          for (const [k, ex] of Object.entries(p.campos)) { const v = E.evaluate(ex, ctx); if (v !== null && v !== undefined && v !== "") s.campos[k] = v; }
        }
        sesion.sugerencias.push(s);
        return;
      }

      // Propone sumar una nota a un elemento que ya existe en una lista (ej. «este hilo se complicó»); el jugador la
      // revisa, le agrega lo que quiera y la acepta con un clic. Si el elemento no existe, no propone nada.
      if (p.sugerir_nota !== undefined) {
        const lista = E.interpolate(p.sugerir_nota, ctx);
        const nombre = E.interpolate(p.nombre || "", ctx).trim();
        const el = nombre ? this.partida.find(lista, nombre) : null;
        if (!el) return;
        const s = { tipo: "nota-en", lista, id: el.id, nombre: el.nombre, texto: E.interpolate(p.texto || "", ctx).trim() };
        // `acciones`: otros botones al lado de «Anotar» que, además de anotar, corren un procedimiento sobre ese elemento
        // (le llega `entrada.lista` y `entrada.id`, más su `entrada`). Ej. «Anotar y avanzar» de un hilo. `si`: expresión
        // con `el` (el elemento con sus campos); sin cumplirla, el botón no sale.
        const botones = [];
        if (Array.isArray(p.acciones)) {
          const antes = ctx.el;
          ctx.el = this.conCampos(lista, el);
          for (const b of p.acciones) {
            if (!b || !b.procedimiento || !this.c.procedimientos[b.procedimiento]) continue;   // sin su paquete, no sale
            if (b.si !== undefined) { let ok = false; try { ok = !!E.evaluate(b.si, ctx); } catch (e) { ok = false; } if (!ok) continue; }
            const bt = { texto: E.interpolate(b.texto || b.procedimiento, ctx).trim(), procedimiento: b.procedimiento, entrada: Object.assign({}, b.entrada || {}) };
            // `nota_como`: el texto de la nota no se anota aparte; le llega al procedimiento como `entrada.<nota_como>` (ej. para
            // que quede dentro de la nota del avance: una sola nota). Si el procedimiento no anota nada, se anota igual, aparte.
            if (b.nota_como) bt.nota_como = String(b.nota_como);
            botones.push(bt);
          }
          ctx.el = antes;
        }
        if (botones.length) s.botones = botones;
        sesion.sugerencias.push(s);
        return;
      }

      // Coloca algo en el mapa de la mazmorra actual (ver js/mazmorra.js). `colocar`: "nuevo" (abre un mapa; `nombre`), "sala"
      // (`forma`, `ancho`, `alto`, `salidas`), "pasillo" (`largo`, `giro`, `lado`, `por_lado`, `cruce`, `ciego`), "escalera", "puerta",
      // "secreta" (una salida secreta más en una pared de la última sala o pasillo: un pasaje escondido)
      // o "nivel" (`cambio`: cuántos niveles sube (+) o baja (−); lo que sigue se dibuja en el plano de ese nivel; con `pendiente: true`, cruza las escaleras que dejó la tirada anterior, si las hay: suben o bajan según su `sentido`).
      // Todos los demás campos son expresiones. No tira nada: solo reparte lo que el paquete ya resolvió.
      if (p.colocar !== undefined) {
        const MZ = N.mazmorra, datos = this.partida && this.partida.datos;
        if (!MZ || !datos) return;
        const v = (k) => (p[k] === undefined ? undefined : E.evaluate(String(p[k]), ctx));
        const tipo = p.colocar;
        if (tipo === "nuevo") { const m = MZ.nuevo(datos, E.interpolate(p.nombre || "", ctx).trim()); if (p.resumen) m.resumen = E.interpolate(String(p.resumen), ctx).trim(); if (U.isObject(p.datos)) m.datos = Object.fromEntries(Object.entries(p.datos).map(([k, x]) => [k, E.evaluate(String(x), ctx)])); if (!p.silencioso) linea("mecanico", T("motor.mapa_de_la_mazmorra_empieza", { nombre: m.nombre })); this.marcarNota(m, sesion.lineas, prof); return; }
        const mapa = this.mapaMazmorra(true);
        let el = null;
        // "datos": suma datos (expresiones) a los de la mazmorra actual y, con `resumen`, cambia la línea bajo su nombre.
        if (tipo === "datos") {
          const rz = MZ.raiz(datos, mapa);
          rz.datos = Object.assign({}, rz.datos, Object.fromEntries(Object.entries(p.datos || {}).map(([k, x]) => [k, E.evaluate(String(x), ctx)])));
          if (p.resumen) rz.resumen = E.interpolate(String(p.resumen), ctx).trim();
          return;
        }
        if (tipo === "sala") el = MZ.colocarSala(mapa, { forma: v("forma"), ancho: v("ancho"), alto: v("alto"), salidas: v("salidas"), etiqueta: v("etiqueta") });
        else if (tipo === "pasillo") el = MZ.colocarPasillo(mapa, { largo: v("largo"), giro: v("giro"), lado: v("lado"), por_lado: v("por_lado"), cruce: v("cruce"), ciego: v("ciego"), etiqueta: v("etiqueta") });
        else if (tipo === "escalera") el = MZ.colocarEscalera(mapa, { etiqueta: v("etiqueta"), sentido: v("sentido") }, datos);
        else if (tipo === "puerta") { MZ.colocarPuerta(mapa); return; }
        else if (tipo === "secreta") { if (!MZ.colocarSecreta(mapa)) linea("ayuda", T("motor.en_el_plano_no_hay_una")); return; }
        else if (tipo === "nivel") {
          const r = p.pendiente ? MZ.cruzarEscaleras(datos, mapa) : MZ.cambiarNivel(datos, mapa, v("cambio"));
          // El jugador llega a la escalera de llegada del otro nivel (no mientras se genera la mazmorra entera: ponerAqui lo evita).
          if (r) { const ll = r.mapa.elementos.filter((e) => e.llegada).pop(); if (ll) MZ.ponerAqui(datos, r.mapa, ll.id); }
          if (r && !p.silencioso) linea("mecanico", T("motor.plano_lo_que_sigue_se_dibuja", { nombre: r.mapa.nombre, x: (r.nuevo ? " " + T("motor.plano_nuevo") : "") }));
          return;
        }
        else throw new Error(T("motor.no_se_colocar_en_el_mapa", { tipo }));
        // Colocar no deja línea (solo avisa si algo se movió o no entró): el plano se mira desde su ficha.
        if (!el) { linea("ayuda", T("motor.en_el_plano_esto_da_contra")); return; }
        // La frase que describe a este elemento (el `decir` justo antes de dibujarlo) no es parte de lo que quedó antes.
        const ult = sesion.lineas[sesion.lineas.length - 1];
        if (ult && ult === this._ultDecir) (this._propias = this._propias || new WeakSet()).add(ult);
        this.marcarNota(el, sesion.lineas, prof);   // lo narrado a partir de acá (contenido, detalles) queda en la ficha de este elemento
        MZ.ponerAqui(datos, mapa, el.id);   // el jugador queda en lo último que se dibujó (no mientras se genera la mazmorra entera)
        if (el.aviso) linea("ayuda", T("motor.en_el_plano", { etiqueta: el.etiqueta, aviso: el.aviso }));
        if (el.superpone) linea("ayuda", T("motor.en_el_mapa_se_superpone_con", { etiqueta: el.etiqueta }));
        return;
      }

      if (p.reformular !== undefined) {
        let t = E.evaluate(p.reformular, ctx);
        for (const id of p.reglas || []) {
          if (t === null || t === undefined || t === "") break;
          t = this.reformular(t, id);
        }
        guardar(t === undefined || t === "" ? null : t);
        return;
      }

      if (p.llamar !== undefined) {
        const id = E.interpolate(p.llamar, ctx);
        const sub = this.nuevoContexto(ctx.entrada);
        for (const [k, ex] of Object.entries(p.con || {})) sub[k] = E.evaluate(ex, ctx);
        // (Comparte también los botones: antes, un paso `botones` dentro de un procedimiento llamado fallaba.)
        const subSesion = this.subSesion(sesion);
        await this.correrId(id, sub, subSesion, prof + 1);
        sesion.pasos = subSesion.pasos;
        guardar(subSesion.resultado);
        return;
      }

      if (p.preguntar !== undefined) {
        // `opciones_de`: una expresión que da una lista de elementos (ej. los `ocupados` de un paso `capacidad`); cada uno es un botón
        // (su `texto` o su `nombre`) y la respuesta es su `id`. Van después de las `opciones` fijas.
        const dinamicas = p.opciones_de !== undefined ? E.evaluate(p.opciones_de, ctx) : null;
        const r = await this.ui.preguntar({
          texto: this.text(p.preguntar, ctx),
          opciones: (p.opciones || []).map((o) => ({ id: o.id, texto: this.text(o.texto, ctx), aprender: o.aprender || null }))
            .concat(Array.isArray(dinamicas) ? dinamicas.filter((o) => o && o.id).map((o) => ({ id: o.id, texto: String(o.texto || o.nombre || o.id), aprender: null })) : []),
          libre: !!p.libre,
          // `omitir` (opcional, con `libre`): el texto del botón que responde vacío (por defecto, «Omitir»).
          omitir: p.omitir !== undefined ? this.text(p.omitir, ctx) : "",
          // Opcional: que la interfaz sugiera las opciones más cercanas a la frase y ofrezca «Otra» (ver docs/formato-paquetes.md).
          proponer: p.proponer ? Object.assign({}, p.proponer, { texto: String(E.evaluate(p.proponer.texto || "texto", ctx) || "") }) : null,
          otra: p.otra ? Object.assign({}, p.otra, { texto: this.text(p.otra.texto, ctx), ayuda: p.otra.ayuda ? this.text(p.otra.ayuda, ctx) : "" }) : null,
        });
        guardar(r === undefined ? null : r);
        return;
      }

      if (p.decir !== undefined) {
        const antes = sesion.lineas.length;
        linea(p.tipo || "narrado", this.text(p.decir, ctx).trim());
        this._ultDecir = sesion.lineas.length > antes ? sesion.lineas[sesion.lineas.length - 1] : null;
        return;
      }

      if (p.escena !== undefined) {
        if (p.escena === "abrir") {
          this.partida.abrirEscena({
            expectativa: E.interpolate(p.expectativa || "", ctx),
            tipo: E.interpolate(p.tipo || "", ctx),
          });
        } else if (p.escena === "cerrar") {
          const abierta = (this.partida.escenaActual() || {}).abierta;
          this.partida.cerrarEscena();
          // Lo que los paquetes piden hacer al cerrar una escena (`al_cerrar_escena`, ej. preguntar qué hilos avanzaron),
          // venga del procedimiento que venga (el fin de escena del Básico, el de otro paquete…). Una sola vez por cierre.
          if (abierta && !sesion.cerrandoEscena) {
            for (const id of this.c.al_cerrar_escena || []) {
              if (this.c.procedimientos[id]) await this.correrAparte(id, ctx.entrada, sesion, prof, { cerrandoEscena: true });
            }
          }
        }
        return;
      }

      // Ofrece anotar una nota de contexto (ver «Contexto» en el panel). `contexto` es el título; `borrador` es el texto
      // inicial (un texto con {expresiones}). La interfaz deja editarlo y devuelve { titulo, texto }, o null si el jugador
      // lo omite. Sin interfaz que lo soporte, no hace nada. (Antes `borrador: "escena"` armaba un resumen de la escena
      // para su nota; se sacó el 2026-12-02 a pedido del jugador: la nota de la escena ya tiene sus cuadros.)
      if (p.contexto !== undefined) {
        if (!this.ui.context) return;
        const r = await this.ui.context({ titulo: E.interpolate(p.contexto, ctx), texto: E.interpolate(p.borrador || "", ctx) });
        if (r && (r.titulo || r.texto)) {
          this.partida.agregarContexto({ titulo: r.titulo, texto: r.texto, escena: null });
          if (p.avisar !== undefined) linea("ayuda", this.text(p.avisar, ctx).trim());
        }
        return;
      }

      if (p.devolver !== undefined) {
        if (U.isObject(p.devolver)) {
          const o = {};
          for (const [k, ex] of Object.entries(p.devolver)) o[k] = E.evaluate(ex, ctx);
          sesion.resultado = o;
        } else {
          sesion.resultado = E.evaluate(p.devolver, ctx);
        }
        return;
      }

      throw new Error(T("motor.paso_desconocido", { stringify: JSON.stringify(p) }));
    }
  }

  // Una regla es { de: "regex", a } o { palabra: "puedo", a } (palabra completa). Sin distinguir mayúsculas.
  const cacheReglas = new Map();
  function expresionRegla(r, banderas) {
    const clave = (r.de !== undefined ? "de:" + r.de : "palabra:" + r.palabra) + "/" + banderas;
    let re = cacheReglas.get(clave);
    if (!re) {
      const fuente = r.de !== undefined ? r.de
        : "(?<![\\p{L}\\p{N}])" + String(r.palabra).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![\\p{L}\\p{N}])";
      re = new RegExp(fuente, "iu" + banderas);
      cacheReglas.set(clave, re);
    }
    re.lastIndex = 0;
    return re;
  }

  function buscarRango(entradas, n) {
    return entradas.find((e) => e.rango && n >= e.rango[0] && n <= e.rango[1]) || null;
  }

  // Qué tira un procedimiento (o una tabla), para mostrarlo en el menú sin correr nada ni tirar dados: las tablas que
  // tira y los procedimientos que llama (estos, por su nombre, sin abrirlos), en orden y sin repetir. `siempre: false`
  // si está dentro de una condición (`si`, `si_vacia`) o en el `luego` de una entrada (depende de lo que salga).
  // Los ids con `{opciones.x}` se resuelven con `opciones` (las de la partida) o el valor por defecto; otros `{…}` se saltean.
  N.tiradasDe = function (c, id, opciones) {
    const salida = [];
    const resolver = (s) => {
      const t = String(s === undefined || s === null ? "" : s).replace(/\{opciones\.([\w]+)\}/g, (m, k) => {
        const v = opciones && opciones[k] !== undefined ? opciones[k] : c.opciones && c.opciones[k] ? c.opciones[k].valor : "";
        return v === undefined || v === null ? "" : String(v);
      });
      return t && !t.includes("{") ? t : null;
    };
    const anotar = (tipo, ref, nombre, siempre) => {
      const ya = salida.find((x) => x.tipo === tipo && x.id === ref);
      if (ya) ya.siempre = ya.siempre || siempre;
      else salida.push({ tipo, id: ref, nombre, siempre });
    };
    const tablasVistas = new Set();
    const tabla = (tid, siempre, prof) => {
      const t = c.tablas[tid];
      anotar("tabla", tid, t.nombre || tid, siempre);
      if (tablasVistas.has(tid) || prof > 8) return;
      tablasVistas.add(tid);
      for (const e of [].concat(t.entradas || [], t.resultados || [])) if (e && e.luego) pasos(e.luego, false, prof + 1);
    };
    const pasos = (lista, siempre, prof) => {
      for (const p of [].concat(lista || [])) {
        if (!p || typeof p !== "object") continue;
        if (p.tirar !== undefined) { const r = resolver(p.tirar); if (r && c.tablas[r]) tabla(r, siempre, prof); }
        if (p.llamar !== undefined) {
          const r = resolver(p.llamar);
          if (r && c.procedimientos[r]) anotar("procedimiento", r, c.procedimientos[r].nombre || r, siempre);
          else if (r && c.tablas[r]) tabla(r, siempre, prof);
        }
        if (p.si !== undefined && (p.entonces || p.sino)) { pasos(p.entonces, false, prof); pasos(p.sino, false, prof); }
        if (p.repetir !== undefined) pasos(p.pasos, siempre, prof);
        if (p.para_cada !== undefined) pasos(p.pasos, false, prof);
        if (p.si_vacia) pasos(p.si_vacia, false, prof);
      }
    };
    if (c.procedimientos[id]) pasos(c.procedimientos[id].pasos, true, 0);
    else if (c.tablas[id]) tabla(id, true, 0);
    return salida;
  };

  // Para mostrar una celda de tabla cruzada «por condición» (ej. el oráculo: [98, 90, 86, 65, 18]) como rangos legibles:
  // prueba cada número posible del dado con las condiciones `si` de los `resultados`, igual que al tirar.
  // Devuelve [{ id, texto, rangos: [[desde, hasta], …] }] (en el orden de `resultados`; sin rangos si nunca sale),
  // o null si el dado no se puede recorrer (más de 1000 valores) o una condición falla.
  N.rangosCelda = function (t, valores, opciones) {
    const ext = U.diceBounds(t.dado);
    if (!ext || ext[1] - ext[0] > 1000 || !(t.resultados || []).length) return null;
    const salida = t.resultados.map((r) => ({ id: r.id, texto: r.texto, rangos: [] }));
    try {
      for (let n = ext[0]; n <= ext[1]; n++) {
        const ctx = Object.assign(Object.create(null), { tirada: n, celda: valores, opciones: opciones || {} });
        const i = t.resultados.findIndex((r) => r.si === undefined || E.evaluate(r.si, ctx));
        if (i < 0) continue;
        const rs = salida[i].rangos, ult = rs[rs.length - 1];
        if (ult && ult[1] === n - 1) ult[1] = n; else rs.push([n, n]);
      }
    } catch (e) { return null; }
    return salida;
  };

  // Campo «barra» (ej. el avance de un hilo, los segmentos de un reloj): `{ "tipo": "barra", "max": 10 }` o
  // `"max_campo": "largo"` (el máximo sale de otro campo del elemento, o de su `defecto`). Devuelve { valor, max }.
  N.barra = function (c, lista, el, ck) {
    const def = (c.estado.listas[lista] || {});
    const cd = (def.campos || {})[ck] || {};
    const campos = (el && el.campos) || {};
    let max = Number(cd.max);
    if (cd.max_campo) {
      const v = N.paquetes.fieldValue(def, campos, cd.max_campo); // con `inferir` (ej. el largo según el subtipo) o el `defecto`
      if (Number(v) > 0) max = Number(v);
    }
    if (!(max > 0)) max = 10;
    max = Math.min(100, Math.round(max));
    const valor = Math.max(0, Math.min(max, Math.round(Number(campos[ck]) || 0)));
    return { valor, max };
  };

  // El rótulo visible de una barra: el valor del campo `rotulo_campo` del elemento (ej. el nombre de un lado de un reloj
  // enfrentado) o, si está vacío, `rotulo`. Sin ninguno de los dos, "" (la barra va sin rótulo).
  N.rotuloBarra = function (c, lista, el, ck) {
    const cd = ((c.estado.listas[lista] || {}).campos || {})[ck] || {};
    const v = cd.rotulo_campo ? String(((el && el.campos) || {})[cd.rotulo_campo] || "").trim() : "";
    return v || cd.rotulo || "";
  };

  // El primer campo «barra» de una lista (o null).
  N.campoBarra = function (c, lista) {
    const e = Object.entries(((c.estado.listas[lista] || {}).campos) || {}).find(([, d]) => d.tipo === "barra");
    return e ? e[0] : null;
  };

  N.Motor = Motor;
})(Narrador);

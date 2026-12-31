// The names that the classes, ids and data attributes of the page had in Spanish, for the packs written with them: a tutorial
// can highlight anything on screen with `donde: "css:<selector>"` (see docs/pack-format.md). This is the only place where they are translated.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
  "use strict";

  const pairs = (text) => new Map((text.trim().split(/\s+/).join(" ").match(/\S+ \S+/g) || []).map((x) => x.split(" ")));

  // Classes and ids: old name, new name.
  const NAMES = pairs(`
    abierta open acc-entrada acc-entry acciones actions acciones-ficha sheet-actions acciones-ficha-caja sheet-actions-box activa active
    activo selected actual current agregar add agregar-btn add-btn agregar-ficha add-sheet ancho wide anot-titulo added-title anot-vacio added-empty
    aprendido learned aqui here archivo file arrastrando dragging arriba above as-colocando st-placing as-destacado st-featured as-elegido st-chosen
    as-lienzo st-canvas as-mapa st-map as-nota-pt st-pt-note as-ocupado st-taken as-pintando st-painting as-sel st-sel atajos shortcuts
    auto-alto auto-height autocompletar autocomplete aviso notice aviso-compartida shared-notice aviso-sin-lugar no-room-notice avisos notices
    avisos-lista notice-list ayuda help ayuda-aviso help-notice ayuda-avisos help-notices ayuda-botones help-buttons ayuda-destacada help-featured
    ayuda-ejemplo help-example ayuda-ejemplos help-examples ayuda-guia help-guide ayuda-i help-i ayuda-intro help-intro ayuda-nota help-note
    ayuda-nota-chica help-note-small ayuda-opcion help-option ayuda-progreso help-progress ayuda-resalte help-highlight ayuda-seccion help-section
    ayuda-tarjeta help-card ayuda-texto help-text ayuda-titulo help-title ayuda-tuts help-tuts ayuda-x help-x barra bar bienvenida welcome
    bienvenida-preguntas welcome-questions borrar delete botones-entrada entry-buttons botones-resultado result-buttons buscar-diario search-journal
    buscar-diario-cuenta search-journal-count buscar-diario-texto search-journal-text buscar-menu search-menu buscar-panel search-panel
    buscar-tabla search-table busq find campo field campo-libre-num free-field-num campos fields cancelar cancel capa-ayuda help-layer
    carpeta-guardado save-folder centro center cerrado closed cerrar-dialogo close-dialog colgada hanging columnas columns completa complete
    con-avisos with-notices con-bienvenida with-welcome con-cuadro with-box con-lateral with-side con-lienzo with-canvas con-menciones with-mentions
    contador counter contexto context continua solid cruzada crossed ctx-barra ctx-bar ctx-cuerpo ctx-body ctx-escena ctx-scene ctx-etiquetas ctx-tags
    ctx-marcar ctx-mark ctx-mover ctx-move ctx-nombran ctx-named ctx-nueva ctx-new cx-barra cn-bar cx-cuerpo cn-body cx-elegir cn-choose
    cx-ficha cn-sheet cx-filtros cn-filters cx-fuerza cn-strength cx-fuerza-sel cn-strength-sel cx-lateral cn-side cx-leyenda cn-legend
    cx-lienzo cn-canvas cx-linea cn-line cx-mapa cn-map cx-nodo cn-node cx-nueva cn-new cx-puntos cn-points cx-resultado cn-result cx-tipo cn-type
    cx-tipo-in cn-type-in cx-tipos cn-types cx-vecinos cn-neighbors d-contexto d-context d-escena d-scene d-jugada d-roll d-nota d-note
    d-sistema d-system de-escena of-scene descartada discarded dialogo dialog dialogo-contenido dialog-content diario journal divisor divider
    divisor-panel panel-divider dlg-asentamiento dlg-settlement dlg-conexiones dlg-connections dlg-contexto dlg-context dlg-ctx-pedir dlg-ctx-ask
    dlg-mapa dlg-map dlg-mazmorra dlg-dungeon dlg-partidas dlg-games dlg-seccion dlg-section editada edited editor-paquete pack-editor elegido chosen
    elegir-idioma choose-language elegir-idiomas choose-languages en-diario in-journal enlace link enlace-tabla table-link entrada entry
    enviar-nota send-note escena-datos scene-data escena-notas scene-notes escena-sel scene-sel escena-sub scene-sub espacio-aviso space-notice
    espacio-barra space-bar espacio-botones space-buttons espacio-cuota space-quota espacio-lista space-list espacio-nombre space-name
    espacio-otras space-others espacio-usado space-used etiqueta tag etiqueta-editable editable-tag expandir expand expectativa expectation
    ficha-msg sheet-msg ficha-titulo sheet-title fichas sheets fijar pin fila row filtro-menu menu-filter filtro-vacio empty-filter
    form-conexion connection-form form-contexto context-form form-ctx-pedir ctx-ask-form form-editar edit-form form-entrada entry-form
    form-mapa-generar map-generate-form form-mapa-nuevo map-new-form form-nota-diario journal-note-form form-nueva new-form form-opciones options-form
    form-paquete-nuevo new-pack-form form-preferencias preferences-form form-reciprocos reciprocal-form form-registro log-form
    form-renombrar rename-form gana wins gen-ayuda gen-help gen-botones gen-buttons gen-fila gen-row gen-opcion gen-option gen-terrenos gen-terrains
    girada rotated grupo group hecha done herramientas tools hijos children hx-aqui hx-here hx-cod hx-code hx-ley-marca hx-legend-mark
    hx-marca hx-mark hx-marca-fondo hx-mark-bg hx-nom hx-name ia ai ia-ancha ai-wide ia-envio ai-request ia-error ai-error ia-espera ai-waiting
    ia-propuesta ai-proposal insignia badge interpretacion interpretation interpretado interpreted item-guia item-guide juego play jugador player
    lateral side lateral-barra side-bar lateral-contenido side-content lateral-extra side-extra lineas lines lista list llena full lleno filled
    lo-nombran named-in lupa lens lupa-diario journal-lens mapa-acciones map-actions mapa-aqui map-here mapa-btn map-btn mapa-cab map-head
    mapa-config map-config mapa-confirmar map-confirm mapa-dentro map-inside mapa-guia map-guide mapa-info map-info mapa-info-cab map-info-head
    mapa-leyenda map-legend mapa-lienzo map-canvas mapa-lote map-batch mapa-msg map-msg mapa-panel map-panel mapa-saber map-known mapa-ver map-view
    mapa-zoom map-zoom marca mark mencion mention menu-atajos menu-shortcuts menu-halladas menu-found mover move mover-barra move-bar
    mz-acciones dg-actions mz-actual dg-current mz-apagado dg-dimmed mz-aqui dg-here mz-aqui-lista dg-here-list mz-aqui-txt dg-here-txt
    mz-aviso dg-notice mz-baldosa dg-tile mz-barra dg-bar mz-chico dg-small mz-choque dg-clash mz-colocando dg-placing mz-colocar dg-place
    mz-conector dg-connector mz-cuerpo dg-body mz-cueva dg-cueva mz-el dg-el mz-en-linea dg-inline mz-entrada dg-entry mz-escalera dg-stairs
    mz-escalon-fondo dg-step-bg mz-ficha dg-token mz-ficha-g dg-token-g mz-ficha-n dg-token-n mz-ficha-oscuro dg-token-dark mz-ficha-sel dg-token-sel
    mz-fichas dg-tokens mz-fondo dg-bg mz-foto dg-picture mz-grilla dg-grid mz-grilla-l dg-grid-l mz-grupo dg-group mz-interior dg-interior
    mz-junta dg-joint mz-lado dg-side mz-libre dg-free mz-lienzo dg-canvas mz-linea dg-line mz-lista dg-list mz-mapa dg-map mz-marca dg-mark
    mz-marca-area dg-mark-area mz-marca-linea dg-mark-line mz-mover dg-move mz-msg dg-msg mz-muro dg-wall mz-muro-borde dg-wall-edge mz-nivel dg-level
    mz-nivel-txt dg-level-txt mz-nota-jug dg-player-note mz-nuevo dg-new mz-pasillo dg-corridor mz-peldano dg-tread mz-pie dg-foot mz-piedra dg-piedra
    mz-piezas dg-pieces mz-piso dg-floor mz-piso-l dg-floor-l mz-puerta dg-door mz-puerta-g dg-door-g mz-puerta-toque dg-door-touch mz-punto dg-point
    mz-puntos dg-points mz-raya dg-stripe mz-rayado dg-hatch mz-rayado-c dg-hatch-c mz-resumen dg-summary mz-roca dg-rock mz-roca-c dg-rock-c
    mz-sala dg-room mz-salida dg-exit mz-secreta dg-secret mz-sel dg-sel mz-sel-mapa dg-sel-map mz-tacho dg-bin mz-tacho-sobre dg-bin-over
    mz-tamano dg-size mz-txt dg-txt mz-txt-chico dg-txt-small mz-zoom-txt dg-zoom-txt niebla fog nombre name nombre-app app-name
    nombre-valor name-value nota-accion action-note nota-en-diario note-in-journal nota-escena scene-note nota-escena-pie scene-note-foot
    nota-lectura read-note nota-sug note-sug notas notes nueva-partida new-game numero number ocultos hidden opcion option origen origin
    panel-cuerpo panel-body papelera trash paq-dep pack-dep paq-dep-falta pack-dep-missing paquetes packs partida game partida-acciones game-actions
    partida-cabeza game-head partida-datos game-data partida-lugar game-place partida-nombre game-name partidas games peligro danger pesos weights
    pistas hints pistas-boton hints-button pistas-campos hints-fields pistas-cuerpo hints-body pistas-escena hints-scene pistas-ficha hints-sheet
    pistas-fila hints-row pistas-frag hints-excerpt pistas-motivos hints-reasons pistas-pie hints-foot pistas-preguntas hints-questions
    pistas-puntaje hints-score pistas-relevantes hints-relevant pistas-resto hints-rest pistas-sec hints-sec pistas-significado hints-meaning
    pistas-texto hints-text plegado-cuerpo fold-body pref-campo pref-field pref-guardado pref-saved pregunta question premisa premise previa previous
    primario primary principal main que-hace what-it-does rangos ranges reabrir-escena reopen-scene ref-ficha ref-sheet ref-nombre ref-name
    ref-tabla ref-table reg item-log reg-meta log-meta reg-texto log-text registro log relaciones relations renombrar rename resaltada highlighted
    respuesta-libre free-answer resumen summary rotulo caption rotulo-botones buttons-caption rotulo-ctx ctx-caption seccion section
    separador separator separador-grupo group-separator significado meaning significado-acciones meaning-actions sin-anotar not-noted sin-dato no-data
    sin-escena-ctx no-scene-ctx solo-terreno terrain-only suave muted sucio dirty sug-aviso sug-notice sug-mover sug-move sug-pregunta sug-question
    sugerencia suggestion tabla table tabla-rel rel-table tablas-halladas tables-found tachados-btn crossed-btn texto-botones text-buttons
    texto-entrada entry-text texto-nota note-text tilde tick tira strip tira-sub strip-sub tiradas rolls tirar-de-nuevo roll-again
    titulo-partida game-title titulo-y-lupa title-and-lens usando-panel using-panel vacia blank vacio empty valor value valores values varios several
    varios-op several-op ver-diario see-journal vista-atajos shortcuts-view
  `);

  // Attributes, without «data-»: old name, new name.
  const ATTRIBUTES = pairs(`
    a to abierta open abrir-partida open-game abrir-tabla open-table accion action accion-ficha sheet-action accion-mapa map-action
    accion-mz dg-action agregar-lista add-list ancho width antes before aprender learn aqui here archivo file as st as-caja st-box as-espacio st-space
    as-espacio-de st-space-of as-nota st-note as-panel st-panel atajo shortcut aviso notice ayuda-op help-op ayuda-t help-t ayuda-v help-v bajar down
    barra bar bienvenida welcome borrar delete borrar-aprendizaje delete-learning borrar-papelera delete-trash borrar-paquete delete-pack
    borrar-partida delete-game borrar-respaldo delete-backup borrar-significado delete-meaning boton-entrada entry-button boton-sug sug-button
    buscar-menu search-menu buscar-menu-campo search-menu-field buscar-tabla search-table busq find cambio change campo field campo-lista list-field
    cancelar cancel cancelar-nota cancel-note cancelar-pregunta cancel-question cerrar close cerrar-dialogo close-dialog clave key codigo code
    completar complete completar-accion complete-action con with confirmar confirm copias-auto auto-copies copias-partida game-copies
    ctx-abrir ctx-open ctx-anotar ctx-note ctx-borrar ctx-delete ctx-borrar-no ctx-delete-no ctx-borrar-ok ctx-delete-ok ctx-marcar ctx-mark
    ctx-marcar-no ctx-mark-no ctx-mover ctx-move ctx-nueva ctx-new ctx-omitir ctx-skip cx cn cx-centro cn-center cx-filtro-lista cn-filter-list
    cx-filtro-tipo cn-filter-type cx-fuerza cn-strength cx-modo cn-mode cx-nodo cn-node cx-prof cn-depth cx-tipo cn-type de from
    descargar-copia download-copy descartar-sugerencia discard-suggestion deshacer-lote undo-batch deshacer-no undo-no deshacer-ok undo-ok editar edit
    editar-nota edit-note editar-paquete edit-pack eje axis elegir-carpeta choose-folder entrada entry entrar-mz enter-dg envio-ia ai-request
    escena scene espacio space expandir expand exportar-paquete export-pack fecha date fijar pin filtro filter filtro-menu menu-filter
    filtro-vacio empty-filter forzada forced generar-mapa generate-map ia ai ia-de ai-of idioma-partida game-language inferir infer insertar insert
    interpretar interpret ir-aqui go-here ir-diario go-journal lateral-atras side-back lateral-cerrar side-close libre free lista list mapa map
    mapa-cab map-head mapa-cfg map-cfg mapa-panel map-panel mapa-saber map-known mapa-terreno map-terrain mapa-visto map-seen menu-halladas menu-found
    modo mode mover move mover-campo move-field mover-partida move-game mover-sel move-sel mover-sug move-sug moverme move-me mz dg mz-abrir dg-open
    mz-caja dg-box mz-el dg-el mz-fcolor dg-token-color mz-ficha dg-token mz-ftam dg-token-size mz-mapa dg-map mz-nota dg-note mz-panel dg-panel
    mz-puerta dg-door mz-punto-de dg-point-of mz-salida dg-exit mz-txt dg-txt nombre name nota-accion action-note nota-sobre note-about olvidar forget
    olvidar-carpeta forget-folder otra other otra-intencion other-intent otra-tabla other-table padre parent paquete pack paso step pendiente pending
    perezoso lazy permiso-carpeta folder-permission pistas hints pistas-copiar hints-copy pistas-mas hints-more plegada folded plegado fold
    quitar-anot-ctx remove-ctx-added quitar-anotacion remove-added quitar-elemento remove-item quitar-registro remove-log reabrir-escena reopen-scene
    reintentar-guardado retry-saving reinterp reinterpret rel-lista rel-list respaldo-partida game-backup responder answer responder-libre answer-free
    restablecer reset restaurar-copia restore-copy restaurar-papelera restore-trash restaurar-paquete restore-pack ret-oferta held-offer retenida held
    retirar withdraw seccion section si yes sin-escena no-scene soltar drop subir up sucio dirty tachados-lista crossed-list terreno terrain
    texto-botones text-buttons tirar roll tirar-tabla roll-table tirar-tabla-menu roll-table-menu tocado touched usar-previa use-previous
    vaciar-papelera empty-trash valor value ver-espacio see-space ver-etiqueta see-tag ver-proc see-proc ver-tabla see-table
    vista-atajos shortcuts-view volver-opciones back-to-options volver-partidas back-to-games
  `);

  // The selector with today's names. What is between quotes (the values) and the names it does not know stay the same.
  N.currentSelector = (selector) => String(selector).replace(/"[^"]*"|'[^']*'|([.#])([a-zA-Z_][\w-]*)|\[data-([\w-]+)/g, (all, sign, name, attribute) =>
    sign ? sign + (NAMES.get(name) || name) : attribute ? "[data-" + (ATTRIBUTES.get(attribute) || attribute) : all);
})(Narrador);

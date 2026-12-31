# Formato de paquetes de contenido (versión 1)

Un **paquete** es un archivo de datos con tablas, procedimientos, textos y reglas de interpretación.
El motor no sabe nada de ninguna herramienta: todo lo que hace sale de los paquetes.

## Archivo

- Contenido en **JSON estricto**.
- Para que funcione abriendo `index.html` con doble clic (sin servidor), el JSON va envuelto así, en un archivo `.js`:

  ```js
  Narrador.paquete({ "formato": 1, "id": "mi-paquete", ... });
  ```

  El botón **Importar paquete** acepta tanto `.js` (con ese envoltorio) como `.json` puro. Nunca se ejecuta el archivo importado: se le saca el envoltorio y se lee como JSON.
- Los paquetes que vienen con la app se listan en `paquetes/indice.js`:

  ```js
  Narrador.indice(["mi-paquete.js"]);
  ```

## Crear y editar paquetes desde la app

En **Paquetes** hay un formulario *Crear un paquete* (vacío, o copia de cualquiera) y cada paquete tiene **Editar**, **Exportar** y, si lo modificaste, **Restaurar original**. El editor (`js/editor.js`) escribe exactamente este formato:

- **Dónde queda lo editado:** en el navegador, sin tocar los archivos. Un paquete nuevo, copiado o importado se guarda como los importados. Si editás uno que viene con la app, queda como **tu versión** (`narrador.paquetes.editados`) que tapa al original; *Restaurar original* la descarta. Ninguno de los dos viaja solo a otro navegador: **Exportar** (o *Descargar .js* dentro del editor) baja un `.js` para ponerlo en `paquetes/` o importarlo.
- **Pestañas con formulario:** General, Estado (valores, listas y sus campos), Opciones, Tablas simples y cruzadas (entradas con rango/peso, `luego`, pegar muchas filas), Procedimientos (los 15 pasos, con `si`/`repetir`/`elegir` anidados), Textos, Atajos, Intérprete, Reformulaciones y Ayuda.
- **Tablas cruzadas, en grilla:** los ejes y sus valores (cambiar el id de un valor actualiza las celdas), y según la forma: números por celda con resultados con condición (un oráculo), un rango por resultado y columna (rangos por columna) o una tabla por celda (con selector de celda). Se crean con tres botones, uno por forma. Con más de dos ejes, o formas mezcladas, queda «Ver o editar como JSON» dentro de la tabla.
- **Intérprete:** intenciones (id, nombre, procedimiento, peso, recordar, temas, «tirar de nuevo»), patrones con un asistente («empieza con…», «contiene…», sin escribir expresiones regulares) y un **probador de frases** que muestra qué intención gana; parámetros por tipo (valor de un eje, resto del texto, nombre de una lista, tabla o procedimiento nombrado); sugerencias de anotación; intención por defecto y desplegable de fichas.
- **Reformulaciones:** conjuntos de reglas (palabra o patrón → reemplazo), modo, primera letra y «requerida».
- **Con JSON (pestaña Avanzado):** cualquier parte del paquete, para pegar contenido de afuera o lo que no tenga formulario. Todo lo que se puede escribir en un `.js` se puede escribir en el editor.
- **Revisión en vivo:** debajo se ven los avisos de siempre (rangos con huecos o repetidos, tablas o procedimientos inexistentes, expresiones mal escritas), calculados con los paquetes activos de la partida más el cambio.
- Cambiar el id de una tabla, lista, valor u opción **no actualiza** los pasos que la nombran; los avisos las marcan.

## Estructura general

```json
{
  "formato": 1,
  "id": "mi-paquete",
  "nombre": "Mi paquete (oráculo propio)",
  "nombre_corto": "Mi paquete",
  "version": "1.0.0",
  "idioma": "es",
  "licencia": "libre — contenido propio",
  "requiere": [],

  "opciones":       { },
  "estado":         { },
  "tablas":         { },
  "procedimientos": { },
  "textos":         { },
  "interprete":     { }
}
```

- **Un solo espacio de nombres:** los paquetes activos se combinan. Si dos paquetes definen el mismo id, **gana el que se carga después** (en la ventana Paquetes se ve al revés: arriba el que gana).
  Así, un paquete chico de variantes (ej. `mis-variantes`) puede cambiar una opción, una tabla o un procedimiento sin tocar el original.
  - **Excepción: las intenciones de los botones.** Lo que se escribe en el cuadro de texto va siempre a la intención que gana, pero un botón (atajo del menú, tirada sugerida de una ficha, acción del mapa, paso `botones`) que nombra una `intencion` usa **la de su propio paquete**; si su paquete no la define, la del paquete que `requiere` con más prioridad; si no, la que gana. Ej.: con otro paquete de oráculo arriba del Básico, el botón «Pregunta de sí o no» del menú Básico usa el oráculo del Básico, y el del otro paquete, el suyo. La intención que pierde queda oculta con el id `<id>@<paquete>` (ej. `pregunta@basico`), y así se guarda en el diario; si ese paquete se desactiva, la tirada vuelve a la intención `<id>` que haya. Las condiciones `cuando.intencion` (pistas, ayuda) la cuentan como `<id>`.
- `idioma`: `es` o `en`, los idiomas de la app. Una partida juega en el idioma del primero de sus paquetes que diga uno de esos dos (si ninguno lo dice, castellano), y con él se entiende lo que se escribe. Si tiene activos paquetes de los dos, al abrirla se pregunta una sola vez con cuál seguir (también se puede seguir con los dos); la respuesta queda en la partida, en `idioma_elegido`. Una partida nueva arranca con los paquetes del idioma en que está la app; uno que no dice idioma, o que dice otro, entra en todas. Los de la app vienen en los dos idiomas: `basico.js` y `basico.en.js` tienen los mismos ids de tablas, opciones y procedimientos, y solo cambian los textos y el id del paquete (`basico-en`). Si cambiás uno, cambiá el otro.
- `requiere` solo avisa si falta un paquete. No carga nada automáticamente.
- `reemplaza` (opcional): id del paquete al que sustituye esta copia. Lo pone solo la app al duplicar; hace que los paquetes que `requieren` al original no avisen que falta.
- `apagado_en_partidas_nuevas` (opcional, `true`): una partida nueva arranca sin este paquete (normalmente arranca con todos los instalados en el idioma de la app). Sigue instalado y se tilda a mano en **Paquetes**. Si otro paquete de la partida nueva lo `requiere`, se activa igual. Ej.: un paquete viejo que otro reemplazó.
- `activar_en_partidas_existentes` (opcional, `true`): al abrir una partida que no tiene este paquete y juega en su mismo idioma (sus paquetes activos dicen ese idioma y ningún otro), se activa solo, **una sola vez** (la partida lo anota en `paquetes_sumados`; si el jugador lo destilda después, no vuelve). Va justo debajo del primer paquete de la partida que lo `requiere` (o arriba de todo si ninguno), y se avisa con un cartel. Ej.: «Exploración», que se sumó así a las partidas que ya existían.
- Un paquete que se repartió entre otros (Mis tablas, 2026-12-10) lo saca el programa de cada partida, una sola vez (la partida lo anota en `paquetes_retirados`), y deja en su lugar al que se quedó con lo principal (Exploración). Los atajos fijados (☆), los movidos de grupo y las secciones plegadas pasan a su paquete nuevo.
- `fuente` (opcional): de dónde sale el contenido (solo informativo).
- `nombre_corto` (opcional): el nombre del menú de atajos y de la sección del panel de ese paquete. Si falta, se usa `nombre` hasta el primer paréntesis.
- `al_cerrar_escena` (opcional): lista de procedimientos que corren **cada vez que se cierra una escena** (el paso `{"escena": "cerrar"}`), venga el cierre del procedimiento que venga (el fin de escena del Básico, el de otro paquete…). Se suman los de todos los paquetes activos; corren una sola vez por cierre, dentro de la misma tirada (sus líneas y botones quedan en ese mensaje del diario) y reciben la misma `entrada`. Ej. el Básico pregunta qué hilos y relojes avanzaron. La revisión avisa si un procedimiento no existe.

## Expresiones

Varios campos aceptan una expresión: un mini-lenguaje seguro (no es JavaScript; el motor lo interpreta).

- Números, `"textos"`, `true`/`false`, `null`.
- Variables con puntos: `estado.tension`, `opciones.relanzar_nada`, `entrada.probabilidad`, `foco.id`, `tirada`, `celda[0]`.
- Operadores: `+ - * / %`, `== != < <= > >=`, `&& || !`, paréntesis.
  `/` es división entera.
- Funciones: `cantidad(lista)`, `par(n)`, `impar(n)`, `vacio(x)`, `min(a,b)`, `max(a,b)`, `texto(x)`, `numero(x)`, `mayuscula(x)` (primera letra), `minuscula(x)`, `termina(x, 'mente')`, `contiene(x, 'cueva|ruina|pozo viejo')` (alguna palabra del texto **empieza** con alguna de esas, sin mayúsculas ni tildes: «cueva» encuentra «Cuevas» pero «mina» no encuentra «camina»; lo que lleva espacios se busca como frase), `parte(x, 0, 1)` (pedazo de un texto, desde 0; sin el final, hasta el final; negativos cuentan desde el final: `parte(x, -1)` es la última letra), `antes(x, '(')` (el texto hasta la primera vez que aparece el separador, sin él ni los espacios del final; si no aparece, el texto entero: «Templo (rituales…)» → «Templo»), `despues(x, '. ')` (el texto después de la primera vez que aparece el separador, sin los espacios del principio; si no aparece, `""`: «Mazmorra: cripta. Chica» → «Chica»), `coincide(x, '[aeiouy]')` (el texto encaja con esa **expresión regular**, sin mayúsculas ni tildes; un patrón mal escrito da falso).
- Funciones que miran la partida (las pone el motor): `escalera_no_entra(sentido, largo, lado)` → por qué no entran unas escaleras que `'baja'` o `'sube'` en el plano de la mazmorra actual (`""` si entran): justo después de cruzar otras escaleras, justo adelante de una llegada, sobre algo ya dibujado, o porque en el otro nivel la llegada no puede caer justo debajo (o encima). Con `largo` (> 0), las escaleras están al final de un pasillo de ese largo que sale del cursor (y con `lado` `'izq'`/`'der'`, a ese costado); el pasillo también tiene que entrar. Sirve para volver a tirar un resultado con escaleras: `"repetir_si": "x.datos.escalera && escalera_no_entra(x.datos.escalera)"`, `"motivo": "{escalera_no_entra(x.datos.escalera)}"` (los resultados de Exploración que dan escaleras llevan `datos.escalera`).
- `donde(lista, campo, valor)`: los elementos de esa lista cuyo campo vale eso (ej. `donde(estado.hilos, 'subtipo', 'conflicto')`, los conflictos abiertos; sirve con `cantidad` y con `opciones_de`).
- Un objeto con `texto` (ej. lo que guarda una tirada) se muestra por su texto al insertarlo en una plantilla.

Dentro de los textos y de algunos campos de id, `{expresión}` se reemplaza por su valor (ej. `"{pnj.nombre}"`).

## 1. Estado

Declara lo que la partida recuerda. Además de esto, el motor maneja siempre por su cuenta: **escenas**, **diario**, **preguntas ya respondidas** y **notas de contexto**.

**Notas de contexto** (sección «Contexto» del panel, independiente de cualquier paquete): notas con título y texto libre para la situación inicial, la trama, cómo va todo. **Cada escena tiene la suya** (se crea sola al empezarla, «Escena N»): muestra su premisa y sus notas `> texto` como cuadros (no tiene Texto propio; el que tenía de antes, como el resumen viejo, queda guardado en la partida pero no se muestra ni se usa). Lo que se suma a una nota desde la ventana de texto (`>> Título: texto`) va en cuadros aparte del texto escrito a mano. Se guardan en la partida (`contexto`). En el texto, las marcas `@`/`#` de las listas de los paquetes activos (ej. `@Brakk`, `#taberna`) funcionan como etiquetas: la ficha de cada elemento muestra las notas que lo nombran. Un paquete puede ofrecer anotar una al terminar algo con el paso `contexto`.

```json
"estado": {
  "valores": {
    "tension": { "texto": "Tensión", "inicial": 2, "min": 1, "max": 3 }
  },
  "listas": {
    "pnjs":    { "texto": "PNJs y facciones", "mencion": "@" },
    "hilos":   { "texto": "Hilos" },
    "lugares": { "texto": "Lugares", "mencion": "#" }
  }
}
```

- Valores y listas aceptan `descripcion`: se muestra al pasar el cursor por su nombre en el panel. También aceptan `ayuda` (texto más largo): suma un botón «?» que lo muestra (ver *7. Ayuda*).
- En el panel, los valores se agrupan en una sección por paquete. Con `"plegado": true` en todos los valores de un paquete, su sección empieza plegada (ej. contadores que solo sirven a veces). Cada sección se puede plegar o desplegar, y el navegador lo recuerda.
- Un valor con `"mazmorra": "salas"` se guarda en los datos de la mazmorra donde estás (`plano.datos.salas`), no en la partida: cada mazmorra tiene el suyo. Se lee y se fija igual (`estado.<id>`). Mientras no se sepa, vale `inicial` y el panel muestra «—»; con `"cuenta_salas": true`, vale las salas del plano que ya se ven. En las partidas de antes, el valor que era de toda la partida queda en el plano actual como `plano.datos.<campo>_antes`. `salas` es la cantidad total: a una mazmorra ya generada que no la tenga, el motor le pone las que se armaron.
- Cada elemento de una lista tiene `nombre`, `notas` y `campos` libres. Las notas que se le suman después desde el diario (un `sugerir_nota` aceptado, las `notas` de un `actualizar`, «@PNJ: texto» escrito por el jugador) no se pegan a `notas`: van en `anotaciones` (`[{ id, texto, escena, fecha, diario }]`), y la ficha muestra cada una en un cuadro aparte con «↩ ver en el diario».
- `mencion`: con qué marcador se nombra en el texto libre (`@Brakk`, `#taberna`).
- `ejemplo` (opcional): cómo se ve el nombre en la ayuda «Atajos y convenciones» (ej. `"NombrePJ"` muestra `%NombrePJ`). Sin él, dice `Nombre`.
- Si otro paquete declara la misma lista, sus `campos` se suman; `mostrar` e `inferir` se suman campo por campo, `orden` agrega al final los campos que todavía no nombraba, y `absorbe` y las `acciones` (botones de la ficha) se suman: así el paquete PNJ agrega «A qué se dedica», «Qué quiere» y «Personalidad» a la ficha de los PNJ del Básico declarando solo `"pnjs": { "acciones": […] }` (el resto —`texto`, `ayuda`…— lo reemplaza el que carga después). Ejemplo (la relación de cada PNJ):

  ```json
  "pnjs": { "campos": { "relacion": { "texto": "Relación con el PJ", "defecto": "neutral",
            "valores": [ { "id": "aliado", "texto": "Aliado" }, { "id": "neutral", "texto": "Neutral" }, "..." ] } } }
  ```

  - `valores` acepta textos sueltos (`["bueno", "malo"]`) o `{ id, texto }`.
  - **Valores que cambiaron de nombre** (`antes`, opcional): `{ "id": "aliado", "texto": "Aliado", "antes": ["amigo"] }`. Al abrir una partida, los elementos que todavía tienen un valor de `antes` pasan a este (se guarda antes una copia de la partida, como con `absorbe`, y un cartel lo avisa). Sirve para reemplazar los valores de otro paquete (ej. 7 relaciones que pasan a ser 5). Vale la definición que gana (la del último paquete que declara el campo). (Sin formulario en el editor: se escribe en **Avanzado (JSON)**.)
  - Un campo con `valores` se muestra como selector: al lado de cada elemento en el panel (se cambia con un clic), al agregar uno, al editarlo y en las sugerencias de anotación.
  - Con `"libre": true` (o `"libre": "numero"`, solo enteros mayores que 0) el selector suma **«Otro (a mano)…»**: en la ficha, al agregar y en las sugerencias aparece un cuadro al lado para escribir el valor; en el panel se pide con un cartel. Lo escrito se guarda tal cual (no tiene que estar en `valores`); vacío o inválido deja el campo sin dato (vale el `defecto`). Con `"libre": "numero"`, `max` (opcional) es el tope: lo que pase se guarda como `max`. Ej. el largo de un hilo y los casilleros de un reloj en el Básico.
  - Si un elemento no tiene el campo, vale el `defecto`. Los pasos `elegir` y `buscar` devuelven el elemento con sus campos completos (`pnj.campos.relacion`).
- **Otras clases de campo** (además de `valores`):
  - `"tipo": "texto"`: texto corto (ej. el código de una casilla). Con `"antes_del_nombre": true` se muestra antes del nombre («1307 · Greenhaven»).
  - `"tipo": "lista", "lista": "lugares"`: se elige un elemento de esa lista y se guarda su **id** (ej. «dentro de» en `lugares`, «lugar» en `pnjs`). Si apunta a la propia lista arma un **árbol** en el panel (un elemento no puede quedar dentro de sí mismo ni de lo que contiene). Los elementos de la lista apuntada muestran quiénes los referencian («PNJs: Rhan»). En `sugerir`, el campo se precarga con una expresión que dé el id (`"campos": {"dentro": "lugar ? lugar.id : ''"}`, con `lugar` de un paso `buscar`).
  - `"tipo": "barra"`: un **número de 0 a un máximo** (ej. el avance de un hilo, los casilleros de un reloj). El máximo es `max` (un número) o sale de otro campo del elemento con `max_campo` (ej. `"max_campo": "largo"`, o su `defecto` si el elemento no lo tiene); sin ninguno, 10 (tope 100). En el panel se ve como una línea de casilleros con − y + debajo del nombre, estirados para llenar la fila (con más de 30, una barra continua que se llena; no en los tachados); en la ficha y al agregar, como un número. Con `"al_llenarse": "procedimiento"`, al llegar al máximo (con el − / + del panel o con el paso `avanzar`) corre ese procedimiento con `entrada.lista`, `entrada.id`, `entrada.nombre`, `entrada.campo` (qué barra se llenó), `entrada.antes`, `entrada.ahora` y `entrada.max`, y su mensaje queda en el diario (cambiarlo a mano en la ficha no lo dispara). Los procedimientos lo mueven con el paso `avanzar`. Opcionales: `"rotulo": "En contra"` (un nombre visible a la izquierda de la barra) y `"rotulo_campo": "lado_contra"` (el rótulo sale de ese campo del elemento; si está vacío, vale `rotulo`; sin ninguno, la barra va sin rótulo), útiles cuando un elemento tiene varias barras (ej. un reloj enfrentado); `"color": "#e08a8a"`, el color de los casilleros llenos de esa barra. `"al_mover": { "procedimiento": "bas_avanzar", "entrada": { "pedir_nota": true } }`: el − / + del panel no mueve la barra directamente, sino que corre ese procedimiento con `entrada.lista`, `entrada.id`, `entrada.campo` y `entrada.cuanto` (+1 o −1), más lo de `entrada` (el procedimiento la mueve con `avanzar`; si se cancela una pregunta, queda como estaba). Con `"nota_como": "nota"` en el `al_mover`, una **nota o tirada del diario que nombra al elemento con su símbolo** (ej. «!El pasado de Ilvar») ofrece debajo «¿Mover … con esta nota / tirada?», con −1 / +1 por cada barra que se ve en el panel (un conflicto: las dos); al tocar uno corre el mismo procedimiento con el texto del mensaje en `entrada.<nota_como>` (de una tirada, «pregunta → respuesta», sin los atajos; así no pregunta qué pasó). No se ofrece si la tirada ya movió ese elemento (ej. un intercambio) o ya propone «¿Anotar en…?». Una sola vez por mensaje; para mover más, el panel o la ficha.
  - `"tipo": "varios", "listas": ["pnjs", "pjs"]`: se **tildan varios** elementos de una o más listas (ej. aliados y enemigos) y se guarda la **lista de ids**. Se edita solo en la ficha (Editar; no aparece en el alta rápida ni en las sugerencias) y en el panel se ve como una línea debajo del elemento («Enemigos: Brakk»). La ficha no ofrece al propio elemento; la búsqueda del panel también lo lee. Se avisa si una lista no existe.
  - `"tipo": "relaciones", "listas": ["pjs", "pnjs"], "niveles": [ … ], "defecto": "neutral"`: un **cuadro** con una fila por elemento de esas listas y una columna por nivel (ej. Aliado, Amistoso, Neutral, Desconfiado, Enemigo); se marca **un solo nivel por fila**. Se guarda `{ id → nivel }`, solo lo que no es el `defecto` (sin dato, la fila vale el defecto). Se edita en la ficha y al agregar (no en las sugerencias); la ficha no ofrece al propio elemento y los tachados solo aparecen si tienen otro nivel. Lo usa el Básico para las **Relaciones** de PJs y PNJs (desde el 2026-12-10).
    - `niveles`: como `valores` (`{ id, texto }`); no se llaman `valores` a propósito, para que no se tomen por un desplegable de un solo valor. Cada nivel puede traer `"conexion": { "fuerza": 3, "tipo": "aliado" }`: las filas con ese nivel son **conexiones** (ver abajo); los niveles sin `conexion` (Neutral) no conectan.
    - `panel_con` (opcional, una de sus `listas`): en el panel se ve la relación con los elementos de esa lista: con **uno solo**, un desplegable al lado del nombre (ej. la relación de un PNJ con el único PJ); con varios, una línea debajo («%Ana: Aliado · %Beto: Neutral»). Las pistas para interpretar leen el campo igual: con uno, su nivel; con varios, «Aliado con Ana, Neutral con Beto», y una condición `campos` de una guía se cumple si **alguno** de esos niveles está en la lista. Sin `panel_con`, el campo no se ve en el panel.
    - En una expresión: `pnj.campos.relaciones[pj.id]` (vacío si es el defecto).
    - Al marcar un nivel (en la ficha o en el panel), si la ficha del otro tiene un campo `relaciones` que incluye esta lista y dice otra cosa, se ofrece **marcar lo mismo del otro lado** (volver al defecto, solo si del otro lado estaba igual). «Revisar emparejamientos» (Conexiones) ofrece solo lo que del otro lado está sin dato.
    - `junta` (opcional): `[ { "campo": "relacion", "con": "pjs" }, { "campo": "aliados", "valor": "aliado" } ]`. Esos campos **desaparecen de la lista**, los declare el paquete que los declare, y al abrir una partida sus datos pasan a este campo, una sola vez, con copia de antes y un cartel (como `antes`): con `con`, el valor suelto del campo viejo (ej. «la relación con el PJ») vale para cada elemento de esa lista; con `valor`, el campo viejo es una lista de ids (un campo `varios`) y cada uno queda con ese nivel. Se aplican en orden (lo de abajo gana). Los valores viejos pasan por los `antes` de los niveles (ej. «amado» → «aliado»); lo que no es un nivel se descarta.
- `"panel": false` en cualquier campo: no se muestra en la línea del panel (sí en la ficha, al agregar y en las sugerencias). Sirve para no llenar el panel de selectores (ej. los casilleros y cómo avanza un reloj).
- **Conexiones** (mapa mental): un campo `relaciones` conecta según el `conexion` de cada nivel (ver arriba). Un campo `lista` o `varios` puede llevar `"conexion": { "fuerza": 3, "tipo": "aliado" }` (fuerza de 1 a 5; el tipo es texto libre y, si falta, se usa el texto del campo). Cada elemento que tilda o elige a otro queda **conectado** con él, con esa intensidad por defecto, sin guardar nada aparte. En la ventana *Conexiones* el jugador cambia la intensidad o el tipo (eso la fija a mano y reemplaza a la derivada), crea conexiones a mano entre cualquier par de elementos y puede **elegir uno** con un dado ponderado por la intensidad. Las conexiones a mano viajan en la partida (`datos.conexiones`: `{ id, a: {lista, id}, b: {lista, id}, fuerza, tipo, nota }`). La lógica es del motor (`js/conexiones.js`); el paquete solo decide qué campos cuentan.
- **Campos que dependen de otros** (ej. «Tipo de lugar»): tres claves en la lista, todas opcionales:
  - `orden`: `["tipo", "terreno", "codigo", …]`, el orden de los campos (los que no figuran van al final).
  - `mostrar`: `{ "dentro": { "campo": "tipo", "valores": ["locacion"] } }` muestra ese campo solo si el otro vale alguno de los `valores`. Con una lista de condiciones (`"tamano": [ {…tipo…}, {…principal…} ]`) tienen que cumplirse todas. Un campo oculto conserva su valor guardado y simplemente no se ve ni se pide (panel, alta, edición y sugerencias; en los formularios aparece y desaparece al elegir). Si el campo del que depende está vacío, no se muestra. Una condición `{ "alguna": [ {…}, {…} ] }` se cumple si se cumple cualquiera de las de adentro (ej. las barras del lado en contra: si la forma es enfrentada **o** el subtipo es conflicto).
  - `inferir`: `{ "tipo": [ { "campo": "dentro", "valor": "locacion" } ] }` dice qué valor tiene un campo vacío según otro que sí tiene dato (la primera regla que se cumple). Sirve para que los elementos que ya existían sin ese campo se vean bien; al guardar el formulario queda escrito. Se avisa si algo nombra un campo que no existe. Otra clase de regla: `{ "campo": "subtipo", "valores": ["reloj"], "valor": "6" }` vale si ese otro campo (con su propio `defecto`) vale alguno de los `valores`: así el valor por defecto depende de otro campo (ej. el largo de un marcador: hilo 10, reloj 6, conflicto 3). Lo respetan la ficha, el panel, las barras (`max_campo`) y los pasos (`elegir`, `buscar`, `para_cada`). En los formularios, un campo con `inferir` que no se tocó a mano sigue a los demás (al elegir otro subtipo, cambia el largo).
  - `desde_notas: true` en un campo con `valores` (ej. el tipo de locación de Lugares, que se sumó después): al abrir una partida, los elementos que lo tienen vacío toman el valor con cuyo texto **empiezan sus notas** (también vale un pedazo del texto: lo separado por «/» y lo de antes de un paréntesis, o uno de los `sinonimos` del valor; palabra entera, gana el más largo). Ej. «Posada / Taberna. Encontrado en…» o «Taberna.» → `posada`. Solo llena lo vacío.
- **Capacidad** (cuánto entra en un elemento, ej. los puntos de interés de un asentamiento): `"capacidad": { "texto": "Puntos de interés", "campo": "tamano", "valores": { "aldea": 6, "pueblo": 12 }, "dentro": "dentro" }`. El máximo de cada elemento sale del valor de su `campo` (con `valores`, que puede traer cualquier cantidad de valores del campo); `dentro` es el campo de la lista que apunta a la misma lista («dentro de»): los elementos que lo tienen apuntando al primero **y no están tachados** son los que ocupan lugar (tachar con ✓ «libera» el espacio y queda como historia). Un elemento sin ese dato (sin tamaño) no tiene límite. El panel muestra «Puntos de interés: 3/12» (con «· llena» al llegar al máximo) y la ficha lo explica; los procedimientos lo leen con el paso `capacidad`. El motor no impide nada: lo que se hace con la zona llena lo decide el paquete.
- **Agrupar en el panel** (opcional): `"agrupar": "subtipo"` ordena los elementos de la lista por ese campo (ej. los marcadores por subtipo, los PNJs por tipo: PNJs, Facciones, Criaturas; no se aplica a una lista con jerarquía, como Lugares) (en el orden de sus `valores`) y pone antes de cada grupo una línea fina con su nombre: el `grupo` del valor (ej. `{ "id": "reloj", "texto": "Reloj", "grupo": "Relojes" }`) o su `texto`. La línea mecánica de una barra que avanza dice el `texto` del valor («Reloj · Huida: …») en vez del nombre de la lista.
- **Qué hace cada valor**: si los `valores` de un campo traen `descripcion`, debajo de su selector (al agregar y en la ficha) sale un desplegable **? Qué hace cada uno** con el texto y la descripción de cada valor (ej. el subtipo de un marcador de progreso).
- **Juntar listas** (`absorbe`, opcional): `"absorbe": [ { "lista": "relojes", "campos": { "subtipo": "'reloj'", "largo": "el.campos.segmentos" } } ]`. Al abrir una partida que todavía tiene esa lista (y ningún paquete activo la declara), sus elementos pasan a esta con el mismo id y los `campos` que digan esas expresiones (con `el`, el elemento como estaba; lo demás se conserva). Todo lo que los nombraba con `{ lista, id }` (diario, botones guardados, conexiones, el último mencionado) pasa a nombrar esta lista. Antes de tocar nada se guarda una copia de la partida como estaba (`narrador.respaldo.<id>` en el navegador; se baja desde Partidas → «Descargar la copia de antes del cambio») y se avisa al jugador. Así el Básico juntó los Relojes y los Conflictos en los Marcadores de progreso.
- **Al agregar a mano** (`al_agregar`, opcional): `"al_agregar": {"procedimiento": "bas_conflicto_agregado", "si": "el.campos.subtipo == 'conflicto' && !el.cerrado", "como": "conflicto"}`. Cuando el jugador agrega un elemento a mano («Agregar a…» o el campo del panel) y cumple `si` (expresión con `el`; sin `si`, siempre), queda como el último mencionado de su lista y corre ese procedimiento, que deja su mensaje en el diario. Le llegan `entrada.lista`, `entrada.id` y `entrada.nombre`; con `como`, también `entrada.<como>` y `entrada.<como>_id`, como en las acciones. No corre con lo que agrega un procedimiento ni con las sugerencias aceptadas. Así el Básico muestra los botones de intercambio de un conflicto creado a mano. Se valida que el procedimiento exista y que `si` se entienda.
- **Su diario en la nota de la escena** (`diario_en_escena`, opcional): `"diario_en_escena": "el.campos.subtipo == 'conflicto'"` (o `true`, para todos). Las **tiradas** que salen en «En el diario» de la ficha de un elemento que cumple la condición (expresión con `el`) se ven también en la nota de su escena, en Contexto, como un cuadro más (ej. los intercambios de un conflicto). Las notas no: las «> texto» ya están y las personales no van. Al corregir el cuadro, el diario no cambia: la ficha se queda con el texto corregido, igual que al corregirlo en la ficha. Se valida que la condición se entienda.
- **Tiradas sugeridas en la ficha** (opcional): `"acciones": [ { "texto": "Buscar lugar", "intencion": "loc_buscar", "si": "!vacio(el.campos.tamano)", "descripcion": "…" }, { "texto": "Taberna", "procedimiento": "exp_taberna", "como": "lugar", "si": "el.campos.tipo == 'locacion'" } ]`. La ficha de cada elemento muestra un botón por acción cuya condición `si` (expresión con `el`, el elemento con sus campos; `aqui`, si es dónde estás en el mapa; y `ultimo`, si es el último mencionado de su lista; sin `si`, siempre) se cumple. Al apretarlo se cierra la ficha, el elemento pasa a ser el último mencionado de su lista y se corre: una `intencion` como si se hubiera escrito (con el elemento en su parámetro de mención de esa lista, así la etiqueta lo muestra), o un `procedimiento` (o tabla) con `entrada` (opcional) y, con `como`, el nombre del elemento en `entrada.<como>` y su id en `entrada.<como>_id` (sirve si hay dos con el mismo nombre: `{"buscar": "lista", "id": "entrada.<como>_id"}`). Se valida que existan la intención o el procedimiento y que `si` se entienda. La `descripcion` se ve al pasar el cursor y, debajo de los botones, en el desplegable **? Qué hace cada uno** (el de la ficha, el del mapa y el del plano de mazmorra): conviene que diga qué hace y cuándo usarlo. Los botones van bajo el título **Acciones**; la lista puede poner otro con `"acciones_titulo"` (ej. `"Tiradas sugeridas"` si todos tiran algo).
  - **`principal`** en una acción la resalta en naranja (tanto en la ficha como en la ventana del plano de la mazmorra): `true`, o una **condición** con el mismo contexto que `si` (ej. `"principal": "vacio(el.campos.detalle)"`), para que vaya en naranja solo cuando es lo recomendable. Pueden ir varias en naranja, o ninguna. Sirve para marcar las que conviene usar ahora; no conviene resaltar una que en ese momento avisa o no hace nada nuevo.
  - **`con_nota`** en una acción (ej. `"con_nota": "Qué pasó (opcional): se suma a la nota del avance"`): la ficha muestra un cuadro de texto debajo de los botones (con ese texto mientras está vacío; con `true`, «Nota (opcional)»). Lo que se escriba le llega a esas acciones como `entrada.nota` (si se deja vacío, no llega). Las acciones sin `con_nota` no lo reciben.
  - **También en la ventana del plano de una mazmorra** (con `mapa.mazmorra` en la lista): debajo del nombre del plano salen las acciones de la ficha de su lugar (las que cumplen `si`). Si el plano no está atado a ningún lugar (ej. «Mapa nuevo»), `si` ve un lugar con el primer valor de `mapa.mazmorra` y la acción se corre sin mencionar nada (se dibuja en el plano que estás viendo). Al apretar, se cierra la ventana y el resultado queda en el diario con el plano chico.
- **Mapa de hexágonos**: una lista con `"mapa": { "texto": "Mapa de casillas", "campo": "codigo", "color_por": "conocimiento" }` suma un botón de mapa en su sección del panel. Dibuja los elementos cuyo campo `campo` (texto) tenga un código de cifras pares: la primera mitad es la columna y la segunda la fila (`1307` = columna 13, fila 07). Cada mitad puede llevar un «-» adelante para ser negativa (`-0105` = columna −1, fila 5; `01-05` = columna 1, fila −5; `-01-05` = las dos), así el mapa crece más allá del 00 (hasta ±99). `color_por` es **opcional** (hoy ningún paquete lo usa): un campo con `valores`: cuanto más abajo está el valor en la lista, más intenso el hexágono. Tocar una casilla vacía permite anotarla; una anotada muestra su ficha. La orientación y qué columnas bajan medio hexágono se eligen en el mapa (por partida).
- **Colores, niebla, ubicación y zoom del mapa**:
  - `mapa.colores`: `{ "campo": "principal", "defecto": "#c9a227", "paleta": { "bosque": "#3f7d4a", … } }` pinta cada casilla según el valor de ese campo (el «rasgo principal»). La intensidad sigue diciendo cuánto se sabe (`color_por`).
  - **Niebla** (opcional, apagada por defecto): si se activa y hay `color_por`, una casilla con ese campo vacío («lo que sé» = nada) se ve gris, sin título y sin ficha; desde el mapa se marca qué se sabe de ella. La casilla «Niebla» (por partida, apagada por defecto) la activa.
  - **Ubicación actual** (📍): por defecto el centro del mapa; «Moverme acá» la cambia. Al llegar, el lugar pasa a ser el último mencionado (así `ultimo.lugares` y «Exploro» lo usan) y, con `mapa.al_llegar` (un valor de `color_por`, ej. `"visitado"`), la casilla sube a ese nivel de conocimiento si estaba por debajo. Se guarda en `datos.mapas.<lista>.aqui`.
  - Además se guarda **qué elemento** está en la casilla (`datos.mapas.<lista>.aquiId`): es «dónde estás», aparte de «el último mencionado» (que cambia cada vez que nombrás algo). Los procedimientos lo leen como `aqui.<lista>` y los parámetros con `aqui: true` lo usan por defecto (ver *Intérprete*). En el selector de la etiqueta, ese elemento va primero con 📍 y cada opción muestra su nombre visible (ej. «0304 · Ohn»); si dos se llaman igual, el valor es su código.
  - **El mapa crece** (con `mapa.generador`): al moverte a una casilla cuyas vecinas quedan fuera de lo que generó el generador, esas vecinas se generan con la misma configuración (guardada en `datos.mapas.<lista>.generacion`: nivel, regiones, frecuencia de rasgos, asentamientos, mazmorras, ríos, terrenos y `area` original). El terreno sigue al de una casilla de al lado según el tamaño de las regiones (chicas ~2 de cada 3 veces, medianas ~4 de cada 5, grandes ~9 de cada 10, «todo mezclado» nunca; mapas viejos sin el dato: 3 de cada 4); si no, sale al azar entre los terrenos elegidos (nunca se copia ni se elige la costa: la tierra nueva pegada al mar, el de antes o el que acaba de salir, es costa). Si el mapa no guardó cuántos asentamientos o mazmorras (mapas viejos), o guardó un valor que el paquete ya no ofrece en sus `opciones`, usa la opción `defecto` del paquete y la guarda. El mar avanza solo si una casilla nueva copia a una vecina de mar (y la mitad de esas veces queda costa). **Ríos:** los que en la generación llegaron al borde (sin mar) quedan abiertos (`riosAbiertos`: número, punta y dirección) y siguen por las casillas nuevas en esa dirección; en las casillas nuevas de terreno de `rio.nacimiento` nacen ríos nuevos (frecuencia `rios`, por casilla del mapa) que van hacia el mar conocido más cercano o, si no hay, alejándose del centro. Un río termina al tocar el mar o al unirse a otro; numeración en `proximoRio`. Cada casilla de afuera se tira una sola vez (`extendidas`), aunque no salga nada; dentro del `area` original no se agrega nada (ahí las casillas vacías son a propósito). Códigos de 0 a 99.
  - **Descubrir al recorrer** (opcional): `mapa.descubrir: { "al_llegar": "todo", "vecinas": "terreno", "campo_terreno": "terreno" }`. Qué se sabe de cada casilla se guarda **en el mapa** de la partida (`datos.mapas.<lista>.conocidas`, por código), no en la ficha. Al apretar «Moverme acá», la casilla sube a `al_llegar` y sus 6 vecinas que existan, a `vecinas` (nunca baja). Con la casilla «Niebla» tildada: `todo` se ve como siempre; `terreno` solo muestra el color y el nombre de su terreno (sin rasgo ni ficha); sin nada, gris. La casilla donde estás siempre se ve. Desde el mapa se cambia a mano («Lo que sabés»). `campo_terreno` es opcional (por defecto, el del generador); los colores salen de `mapa.colores.paleta` con el id del terreno.
  - **Acciones al llegar** (opcional): `mapa.al_llegar_acciones: [ { "texto": "🎲 Entrar en la casilla", "procedimiento": "vj_entrar", "entrada": { "explorar": "no" }, "descripcion": "…" } ]`. En la casilla donde estás, la ficha del mapa muestra un botón por acción; al apretarlo se cierra el mapa y se corre el procedimiento (con `entrada` como `entrada.*`; el lugar es el último mencionado, que «Moverme acá» ya fijó). Se avisa si el procedimiento no existe. En vez de `procedimiento` se puede poner `intencion` (ej. `"intencion": "loc_buscar"`): corre como el botón de una ficha (la casilla es el lugar y se eligen los parámetros que falten). Qué botones van en naranja: con `principal` (`true` o una condición con el mismo contexto que `si`, ej. `"principal": "el.campos.principal == el.campos.terreno && vacio(el.notas)"` para «Explorar» solo si la casilla todavía no tiene rasgo) en alguna acción, van las que lo cumplen (varias, o ninguna); si ninguna acción pone `principal`, va la primera. Con `"secundaria": true` el botón nunca va en naranja.
    - `donde` (opcional): `"aqui"` (por defecto, solo en la casilla donde estás) o `"todas"` (en cualquier casilla anotada que elijas). `si` (opcional): expresión con `el` (lo que hay en la casilla, con sus campos), `aqui` (¿estás en esa casilla?) y `conocida` (¿sabés qué hay?; con niebla, solo si la ves entera). Ej.: `{ "texto": "🎲 Entrar en la casilla", "procedimiento": "vj_entrar", "donde": "todas", "si": "!aqui" }`. `sin_anotar: true` (opcional): la acción también se ofrece en una casilla **sin anotar**; al apretarla, antes se tira y anota la casilla (con el terreno que más se repite entre sus vecinas) y después corre la acción. Si ninguna acción lo marca, en esas casillas se ofrece solo la primera con `donde: "todas"`. Al apretar, lo que hay en la casilla elegida pasa a ser el último mencionado (así el procedimiento actúa sobre ella aunque no estés ahí).
  - **Marcas** (opcional): `mapa.marcas: [ { "icono": "💀", "texto": "Mazmorra", "campo": "tipo", "valores": ["mazmorra"] } ]`. Una casilla muestra el ícono si ella, o algo que está dentro de ella (por el campo «dentro de», a cualquier profundidad y sin tachar), tiene en `campo` uno de esos `valores`. Con niebla, solo en las casillas que conocés del todo. El ícono va arriba del código, el título del hexágono nombra lo que hay y la leyenda lo explica. Opcionales: `color` (fondo de la insignia del emoji) y `svg` (dibujo propio a color, en lugar del emoji: lista de trazos `{ "d": "<path SVG en grilla de 24×24>", "c": "#color" }`, con contorno oscuro automático; el `icono` queda de respaldo). Se valida que haya `icono`, que el campo exista y que haya `valores`.
  - **Mazmorras del generador** (opcional): `generador.mazmorras: { "texto": "Mazmorras", "procedimiento": "mapa_mazmorra", "si": "el.campos.principal != 'asentamiento'", "campos": { "tipo": "mazmorra" }, "opciones": [ { "texto": "Ninguna", "prob": 0 }, { "texto": "Algunas", "prob": 0.1, "defecto": true }, { "texto": "Todas las posibles", "prob": 1 } ] }`. Suma un desplegable al formulario de generar. En cada casilla anotada (no el mar) que cumple `si` (con `el` = la casilla nueva), con la probabilidad elegida, se corre `procedimiento` (devuelve `{ nombre, notas }`) y se anota un elemento «dentro de» la casilla con esos `campos` fijos. Si devuelve algo más con el nombre de un campo de la lista (ej. `{ "nombre": …, "notas": …, "mz_tipo": "ti.datos.id" }`), también se anota en ese campo, y le llega al procedimiento de `entrada` como `entrada.<campo>`. Con `"entrada": "procedimiento"` (opcional), cada mazmorra generada abre además su plano (atado a ella) y corre ese procedimiento para dibujar la primera zona, igual que al agregarla a mano (el motor no cambia el plano abierto: las colocaciones van al plano nuevo). Es parte del lote: «Deshacer» lo borra (con sus planos).
    - `"rehacer": "marca"` (opcional; ej. la fecha en que cambiaron las tablas de mazmorra): al abrir cada partida, una sola vez por marca (queda en `datos.mazmorras_rehechas` como `"lista:marca"`), **se rehacen todas sus mazmorras**: los elementos con los `campos` fijos de arriba se borran con lo que tienen adentro (por el campo «dentro de») y, en su lugar (misma posición en la lista, mismo «dentro de», tachada si lo estaba, mismo lote), sale otra con `procedimiento` (el terreno es el del lugar donde está) y su plano con `entrada`. Todos los planos se borran; los que no eran de una mazmorra de la lista también se rehacen como mazmorra nueva. Las tiradas del diario quedan, sin los planos. Antes se guarda la copia de antes del cambio (reemplaza la de un cambio anterior, si había) y un cartel avisa cuántas se rehicieron. Las partidas nuevas solo guardan la marca. Para pedirlo de nuevo más adelante, se cambia la marca.
  - **En las acciones de casilla** (`mapa.al_llegar_acciones` y `acciones` de la ficha), la expresión `si` ve `mazmorra`: el nombre de la mazmorra viva que hay dentro de la casilla (`""` si no hay; sale de `mapa.mazmorra`), y el procedimiento la recibe como `entrada.mazmorra`. Sirve para cambiar «Agregar mazmorra» (`vacio(mazmorra)`) por «Cambiar mazmorra» (`!vacio(mazmorra)`). Además, el motor suma en la casilla un botón «🧭 Entrar en la mazmorra» que abre su ficha y su plano. Ese botón va en naranja cuando estás en la casilla; `mapa.mazmorra.principal` (opcional: `true`, `false` o una condición con el mismo contexto) lo cambia. También se usa cuando el mapa crece (en mapas generados antes de esta opción, vale la opción `defecto`).
  - **Color y nombre en el mapa** (con `mapa.colores` y un campo de terreno): el anillo de afuera de cada hexágono lleva el color del **terreno** y el interior el del **rasgo** (`colores.campo`); si son el mismo, se ve de un solo color. Si el rasgo no es el terreno, debajo del nombre va el terreno entre `<…>` (la primera palabra: «<Bosque>»). La leyenda muestra los colores de los dos.
  - **Terreno y rasgo principal van juntos** (con `generador.campo_terreno` y `campo_principal`): al cambiar a mano uno de los dos en la ficha o en el panel, mientras la casilla sea solo terreno el otro lo sigue, y el nombre también si era el de por defecto («Pantano»). Una casilla con otro rasgo (un río) conserva su terreno: es el que usan Explorar y el tiempo de viaje.
  - Las condiciones `si` de los botones (`acciones` de la ficha, acciones del mapa, mazmorras del generador) ven los campos **como los muestra la ficha**: lo que falta toma lo que se deduce con `inferir` o el `defecto` (ej. una casilla generada sin «Tipo» vale «casilla» porque tiene código).
  - **Deshacer** una generación vuelve al tamaño y a la configuración de generación anteriores; la ubicación (📍) vuelve a la de por defecto solo si su casilla era de lo deshecho.
  - **Guía rápida** (opcional): `mapa.guia_rapida: { "boton": "🧭 Cómo explorar", "titulo": "…", "texto": "…" }` suma un botón junto al título del mapa que abre (y con otro clic cierra) una nota con ese texto (mismo formato que la ayuda: párrafos, `**negrita**` y `` `código` `` y `[[tirar:id_procedimiento|Texto]]`, que pone un botón que corre ese procedimiento). Pensado para un resumen breve de cómo se usa; la guía larga sigue en `ayuda.guia`.
  - **Zoom**: botones − / + / Ajustar / 100 % y la rueda del mouse (`datos.mapas.<lista>.zoom`); «Mi ubicación» centra el mapa en el 📍.
  - Los campos que apuntan a otra lista cargan sus opciones al tocarlos en el panel (rápido con cientos de elementos).
- **Generador de mapas**: `mapa.generador` suma el botón *Generar un mapa…* al mapa (con el mapa ya dibujado, dentro de «⚙ Opciones del mapa», en la barra de arriba, junto con cómo se numeran los hexágonos y «Deshacer»; la leyenda de colores e íconos se abre con «Leyenda», al lado): `{ "procedimiento": "mapa_casilla", "campo_terreno": "terreno", "niveles": [ { "id": "principal", "texto": "…", "descripcion": "…", "defecto": true } ] }`. El jugador elige tamaño (columnas × filas, por defecto 15 × 15), la casilla del centro (por defecto 0000, donde empieza; a la izquierda y arriba siguen las negativas, y puede poner el centro de su mapa para que los códigos coincidan), nivel, tamaño de las regiones de terreno, frecuencia de lo notable, qué se sabe de lo generado y qué terrenos pueden salir (los `valores` del campo de terreno). El motor reparte el terreno por regiones (semillas al azar y casilla más cercana) y, por casilla, llama al procedimiento con `entrada.terreno` y `entrada.nivel`; este devuelve `{ notable, titulo, detalle }` (un `devolver` con objeto). Los `id` de los niveles tienen un significado fijo en el motor; los textos son del paquete:
  - `nada`: solo dibuja la grilla (no anota nada); `terreno`: cada casilla con su terreno; `notable`: solo las casillas con algo notable; `principal`: todas, con el rasgo notable (o el terreno) como título; `completo`: como `principal` + el detalle del rasgo (lo que sale de sus tablas encadenadas) en las notas.
  - **Rasgo principal**: con `campo_principal` el generador guarda en cada casilla su clase (el terreno, o la de su rasgo notable según `rasgos`: lista de `{ "patron": "regex sobre el título sin tildes", "tipo": "id" }`, gana el primero que encaje; `mar.tipo` y `rio.tipo` para esos). **Un solo terreno por casilla:** si el rasgo es también un `id` del campo de terreno (un pantano, unas colinas), ese pasa a ser el terreno de la casilla; si no (río, lago, asentamiento…), la casilla conserva el terreno de fondo. Lo mismo al completar una casilla, y al abrir una partida se corrigen las casillas generadas antes de esta regla (las marcadas `generado` cuyo título encaja con un `rasgo`-terreno distinto de su terreno). Por eso un rasgo menor que no debe cambiar el terreno de la casilla (un bosquecillo, un afloramiento) necesita su propia clase en `rasgos` y su propio valor en el campo principal, no uno de terreno.
  - **Cambiar los patrones `rasgos`**: al abrir una partida, si los `rasgos` del paquete no son los mismos con los que se revisó su mapa (la firma queda en `datos.mapas.<lista>.firma_rasgos`), las casillas `generado` que eran «solo terreno» (rasgo = terreno) y cuyo título ahora da otra clase se reclasifican, **una sola vez** (un cambio hecho a mano después no se vuelve a pisar). Si la clase nueva no es un terreno, el terreno de fondo se deduce de las 6 vecinas: queda el que tenía si alguna vecina lo comparte; si no, el que más se repite entre ellas; si ninguna tiene terreno, no se toca.
  - **Mar y ríos** (opcionales, los declara el paquete): `"mar": { "texto": "Mar", "costa": "costa" }` deja elegir un lado y un tamaño; el mar es una franja irregular pegada a ese lado (sus casillas se anotan con ese texto y su rasgo principal es `tipo`) y la tierra que lo toca toma el terreno `costa`. La costa no se ofrece como terreno de las regiones (sale sola junto al mar); al abrir una partida, una sola vez por mapa (`costa_revisada`), las casillas generadas de costa sin mar al lado que el jugador no pisó pasan al terreno de sus vecinas. Si `tipo` es también un valor del terreno (ej. `mar`), las casillas de mar llevan ese terreno (tiempo de viaje, exploración…), no se ofrece como región de tierra en «Terrenos que pueden salir», y al abrir una partida las casillas sin terreno cuyo rasgo es un terreno lo toman. `sigue` (opcional, de 0 a 1, ej. `0.9`): cuando el mapa crece, una casilla nueva con todas sus vecinas de mar sigue siendo mar con esa chance, y con algunas, en proporción (la mitad de vecinas de mar, la mitad de chance); si no, es tierra (y por tocar el mar, costa). Sin `sigue`, copia una vecina de mar y la mitad de las veces sale costa. `"rio": { "texto": "Río", "nacimiento": ["montanas", "colinas"], "procedimiento": "mapa_rio" }` deja elegir cuántos ríos: cada uno nace en uno de esos terrenos y baja hacia el mar (o hacia un punto del borde) y se une a otro río si lo toca. Sus casillas se titulan «Río 1», «Río 2»…; si la casilla ya tenía un rasgo notable, conserva su título y la nota dice «Lo cruza: Río n». Con *completo*, el procedimiento (devuelve `{ detalle }`) da el detalle del río en su primera casilla. Con *solo el terreno* no hay ríos.
  - **Completar esta casilla**: con `generador.detalle` (procedimiento que recibe `entrada.tipo` y devuelve `{ detalle }`) y `generador.asentamiento` (`{ tipo, campo_tamano, defecto, tamanos: [ { patron, tamano } ] }`), la ficha de una casilla vacía del mapa suma «🎲 Tirar esta casilla» (con su terreno a elegir; por defecto el de las vecinas), que tira su rasgo con `procedimiento`. (Hasta el 2026-11-15 las casillas anotadas tenían además «🎲 Completar con tiradas», que tiraba el detalle de su rasgo; se sacó a pedido del jugador.) Los asentamientos quedan con tamaño (deducido del texto o `defecto`); el generador también lo completa.
    - **Cantidad propia de asentamientos** (opcional): `asentamiento.opciones: [ { "texto": "Pocos (~1 de cada 30 casillas)", "prob": 0.033, "defecto": true } ]`, con `texto_opciones` (rótulo del desplegable, por defecto «Asentamientos») y `texto` (título de la casilla, por defecto «Asentamiento»). El generador muestra el desplegable; con una probabilidad elegida, los asentamientos que da `procedimiento` no cuentan (la casilla queda como su terreno) y cada casilla de tierra tiene esa probabilidad de ser un asentamiento (en «completo», con el detalle de `detalle` y `tipo` = el del asentamiento). Mapas generados antes, sin el dato guardado: los asentamientos siguen saliendo de la tabla.
  - Lo ya anotado en una casilla no se pisa. Lo generado queda marcado (`generado`) y se puede **deshacer** (se conservan las casillas que ya tienen registro).
- **Nombrar por alias**: un lugar también se nombra por el valor de sus campos con `antes_del_nombre` (`#1307`).
- **Registro**: una lista con `"registro": { "texto": "Registro del lugar", "origenes": [ { "id": "visite", "texto": "Lo vi / visité" } ] }` deja anotar en cada elemento líneas con lo que se fue sabiendo (texto, origen y escena). Se ve y se edita con el botón 📖 del panel (o desde *Editar*). Se guarda en `elemento.registro`. Las **notas** (`//…`) no tienen ninguna función. En cambio, una frase **sin signos de pregunta** que nombra un elemento con registro (ej. «Hay una aldea en #1307») queda en el diario como nota, sin tirar el oráculo, y ofrece «¿Agregar al registro de…?». Esto vale cuando la intención que habría tomado la frase tiene `"afirmable": true` (ej. la pregunta de sí/no); con `?` se le pregunta al oráculo como siempre. Con `registro.deducir` (lista de `{ patron, texto, campos }`, el primero que encaje con la frase sin las menciones) y un solo elemento nombrado, ofrece además «¿Marcar … como «Aldea»?», que completa esos campos (ej. Tamaño y Rasgo principal). Si ningún patrón encaja (no se dice el tamaño), no deduce nada. Con `registro.renombrar` (lista de `{ patron }` cuyo primer grupo captura el nombre, ej. «se llama X») y un solo elemento nombrado, ofrece además «¿Llamar a … así?» con el nombre cargado y editable, que lo renombra.

## 2. Tablas

Todas tienen `nombre`, `tipo`, `dado` y, opcionalmente:
- `sinonimos`: palabras con las que el jugador la nombra ("tirá en *descriptores*").
- `nota`: explicación que se muestra en la ventana Tablas.
- `detalle`: plantilla que se agrega a la línea de la tirada. Puede usar `tirada` y `celda`; ej. `"{celda[1]}% sí"`.
- `grupo`: tema de la tabla (ej. `"Palabras al azar · Lugares"`). Las listas de tablas (etiqueta editable, ventana Tablas) la muestran agrupada.
- `procedimiento`: lo que se hace cuando se pide la tabla directamente (por nombre, desde la ventana Tablas o con `llamar`). El procedimiento recibe la variable `tabla` con el id. Ej. para que una tabla de palabras tire dos veces:

  ```json
  "tirar_dos": { "pasos": [ { "tirar": "{tabla}", "guardar": "a" }, { "tirar": "{tabla}", "guardar": "b" }, { "decir": "{a.texto} / {b.texto}" } ] }
  ```

  (El paso `tirar` dentro del procedimiento tira normalmente en la tabla; no vuelve a llamar al procedimiento.)
- `temas`: expresiones regulares (sobre el texto normalizado) que reconocen preguntas sobre el tema de la tabla, ej. `"^(?:que|como)\\b.*?\\b(animal(?:es)?)\\b"`. Las usa el intérprete para elegir la tabla (ver 6, `temas`). Si dos tablas empatan (el tema empieza en el mismo lugar de la frase y tiene el mismo largo), gana la del paquete con más prioridad: así una tabla propia le gana a la vieja que reemplaza mientras las dos están activas.
- `palabras`: `true` si lo que sale de la tabla son **palabras para interpretar** (ej. Acción, Tema, Descriptor). Las «Pistas» pueden cruzar solo esas palabras con lo que ya está escrito (ver 8; está apagado por defecto: peso 0 en Opciones); si ninguna tabla de la tirada lo marca, cruzan los resultados de todas las tablas menos las cruzadas (que dan sí/no).
- `respuesta`: `true` si lo que sale de la tabla **ya es una respuesta** y no hay nada que interpretar (ej. el clima, las medidas de una sala, la edad de un PNJ). El botón **Interpretación** aparece debajo de una tirada si salió algo de al menos una tabla **sin** esta marca (ver 8). Sin la marca, se entiende que el resultado se interpreta. (Sin formulario en el editor: se escribe en **Avanzado (JSON)**.)
- `tipo_interpretacion` (opcional): de qué habla lo que sale, para cuando se interpreta con IA: `"persona"` (cómo es alguien, a qué se dedica, qué quiere), `"gancho"` (un giro o un punto de partida para la historia), `"lugar"` (cómo es un sitio), `"objeto"` (una cosa, un poder o una trampa) o `"conversacion"` (qué dice alguien o de qué quiere hablar). Se elige en el editor, en **Tipo para interpretar con IA**. Sin tipo, o con uno que no existe (da un aviso), no se manda ninguno (ver 8).
- `pistas`: lista de palabras (sin tildes) que **sugieren** la tabla sin elegirla: si la pregunta tiene una palabra que empieza así, la tabla aparece entre las opciones de un paso `preguntar` con `proponer`. Nunca se tira sola. Además cuentan, con menos peso, las palabras del nombre, los sinónimos y el grupo.

**Dados:** `d100`, `d10`, `2d6`, etc., o `pesos` (elección ponderada).

Al cargar, el motor revisa que cada tabla de rangos cubra el dado completo, sin huecos ni números repetidos, y avisa si no. Es útil para controlar tablas largas.

### 2a. Tabla simple

```json
"encuentro": {
  "nombre": "Encuentro", "tipo": "simple", "dado": "d10",
  "entradas": [
    { "rango": "1-6",  "id": "nada",    "texto": "Nada" },
    { "rango": "7-10", "id": "alguien", "texto": "Aparece alguien conocido",
      "luego": [ { "elegir": "pnjs", "guardar": "pnj" } ] }
  ]
}
```

(Los ejemplos de este documento son inventados; el contenido real vive en los paquetes.)

- **Atajo** para tablas de 1 a N sin rangos: `"lista": ["Rojo", "Verde", "Azul", ...]` (posición 1 = tirada 1).
- **Por pesos** (ej. temas de una aventura): `"dado": "pesos"` y cada entrada con `"peso": 2`.
  Con `"pesos_opcion": "pesos_temas"`, una opción con valor `{ "accion": 4, "misterio": 1 }` reemplaza los pesos de esas entradas (por `id`).
- Campos opcionales de cada entrada:
  - `id`, `texto`, `nota`
  - `luego`: pasos de procedimiento que se ejecutan si sale esa entrada. También vale en las entradas de las tablas cruzadas. Encadenándolas, una sola frase tira varias tablas (ej. terreno → rasgo → monumento; la línea de cada tirada se ve aparte). Cuidado con los ciclos: hay un tope de profundidad.
  - `relanzar_si`: expresión; si da verdadero, se vuelve a tirar. Ejemplo: `"relanzar_si": "opciones.relanzar_nada"`.
  - `datos`: cualquier dato extra.

### 2b. Tabla cruzada

Las dimensiones se llaman `ejes`. El contexto (probabilidad, tensión, relación, tema…) elige la celda, y el dado elige dentro de la celda. Hay tres formas de escribir las celdas:

**(i) Celdas con números + resultados con condición** (ej. un oráculo de probabilidad × tensión):

```json
"oraculo": {
  "nombre": "Oráculo", "tipo": "cruzada", "dado": "d100",
  "ejes": [
    { "id": "probabilidad", "valores": [
        { "id": "imposible", "texto": "Imposible", "atajo": "----", "sinonimos": ["imposible"] },
        { "id": "50_50", "texto": "50/50", "sinonimos": ["quizás", "puede ser"] } ] },
    { "id": "tension", "valores": [1,2,3] }
  ],
  "resultados": [
    { "id": "si_exc", "texto": "Sí excepcional", "si": "tirada <= celda[0]" },
    { "id": "si",     "texto": "Sí",             "si": "tirada <= celda[1]" },
    { "id": "no_exc", "texto": "No excepcional", "si": "celda[2] > 0 && tirada >= celda[2]" },
    { "id": "no",     "texto": "No" }
  ],
  "celdas": {
    "imposible": { "1": [0,2,70], "2": [1,6,75], "3": [2,10,80] },
    "50_50":     { "1": [7,45,88], "2": [10,50,90], "3": [13,55,93] }
  }
}
```

Cada celda lleva sus números en el mismo orden (`[sí excepcional, % sí, no excepcional]`). Gana el primer resultado cuya condición se cumple.
El orden de las claves no importa (ej. tensión 3 → 1).

**De dónde sale cada coordenada:** en el paso `tirar` con `"ejes": {...}`; si no viene, de `"de"` en el eje (una expresión, ej. `"de": "estado.tension"`); si tampoco, de `"defecto"`.

**(ii) Cada celda es una tabla simple** (ej. actitud × d10, o relación × d100):

```json
"trato_pnj": {
  "tipo": "cruzada", "dado": "d10",
  "ejes": [ { "id": "actitud", "valores": [ { "id": "hostil", "texto": "Hostil" } ] } ],
  "celdas": { "hostil": { "lista": ["...", "..."] } }
}
```

**(iii) Cada resultado dice su rango en cada columna** (útil cuando la tabla se lee mejor así):

```json
"giros": {
  "tipo": "cruzada", "dado": "d100",
  "ejes": [ { "id": "tema", "valores": ["accion", "misterio", "viaje"] } ],
  "resultados": [
    { "id": "nada", "texto": "Nada",
      "rangos": { "accion": "1-20", "misterio": "1-15", "viaje": "1-30" },
      "relanzar_si": "opciones.relanzar_nada" },
    { "id": "persecucion", "texto": "Persecución", "nota": "...", "rangos": { "accion": "21-35", "viaje": "31-40" } }
  ]
}
```

Un rango vacío o `"-"` significa que ese resultado no existe en esa columna.

## 3. Procedimientos

Un procedimiento es una lista de **pasos**. Cada paso puede guardar su resultado en una variable, que los pasos siguientes y los textos pueden usar.

```json
"evento_aleatorio": {
  "nombre": "Evento aleatorio",
  "pasos": [
    { "tirar": "foco_evento", "guardar": "foco" },
    { "llamar": "{opciones.significado_evento}", "guardar": "significado" },
    { "decir": "evento.resumen" }
  ]
}
```

| Paso | Qué hace |
|---|---|
| `{"tirar": "tabla", "ejes": {"tension": "estado.tension"}, "guardar": "x"}` | Tira en una tabla. En las cruzadas, `ejes` dice de dónde sale cada coordenada. |
| `{"dado": "1d10", "texto": "¿Se altera?", "guardar": "t"}` | Tira un dado suelto (`texto` es la etiqueta de la línea). Acepta `repetir_si` y `motivo` como `tirar`. `dado` también acepta una **expresión**: varias tiradas y números fijos sumados o restados (`1d7+2d4`, `1d100+10d12+30`, `2d6-1`; hasta 30 términos, 1000 dados por término). Con varios términos la línea muestra cada dado y el total; con `"detalle": true` lo muestra también para un solo dado. Guarda el total. En una expresión, `dado_valido(x)` dice si el texto `x` se entiende como tirada. |
| `{"si": "expr", "entonces": [...], "sino": [...]}` | Condición. |
| `{"tirar": "xp_mz_sala_contenido", "quedarse": "menor", "guardar": "c"}` | Tira el dado de la tabla **dos veces** y vale el menor (`"menor"`) o el mayor (`"mayor"`). La línea muestra las dos tiradas y con cuál se quedó (ej. `d20: 7 y 15, el menor: 7 → …`). Ej. el contenido del pasillo usa la tabla de la sala con el menor de dos: más pasillos vacíos. |
| `{"tirar": "motivacion", "guardar": "n2", "repetir_si": "n2.tirada == n1.tirada"}` | Vuelve a tirar mientras la condición (que ya ve lo que salió) sea verdadera. Las tiradas descartadas se ven en la línea; con `"motivo": "texto"` (una plantilla) la línea dice por qué se volvió a tirar. |
| `{"tirar": "xp_mz_tamano", "ejes": {…}, "usar": "tz", "guardar": "t"}` | `usar` (una expresión): el texto de un resultado que **ya salió antes** (ej. el tamaño de una mazmorra, tirado al crearla). Si la tabla (en la celda que dicen los ejes) tiene una entrada con ese texto (sin mayúsculas ni tildes), se usa esa **sin tirar**: la línea dice «… → texto (ya estaba: no se tira)» y lo guardado lleva `usado: true`. Si está vacío o no coincide, se tira como siempre; con `"solo_usar": true`, en cambio, no se tira y lo guardado es nulo (para que el procedimiento decida). Con `"usar_ultima": "condición"`, si se cumple, usa el último resultado de la tabla (el más alto) sin tirar. |
| `{"tirar": "loc_buscar", "guardar": "r", "conservar_al_repetir": "r.id == 'si'"}` | Si la condición (que ya ve lo que salió) se cumple, **«Tirar de nuevo»** no vuelve a tirar en esta tabla: usa el mismo resultado (la línea dice «(se mantiene)») y vuelve a tirar el resto. Ej.: «Buscar lugar» ya encontrado → solo se vuelven a tirar el nombre y los datos del lugar. Cambiar la etiqueta (otros datos) vuelve a tirar todo. Con `"boton_repetir": "Tirar otros datos del lugar"` (y `"ayuda_repetir"`, lo que dice al pasar el cursor) el botón dice eso en vez de «Tirar de nuevo» mientras haya algo que se mantiene. |
| `{"repetir": "opciones.cantidad", "pasos": [...]}` | Corre los pasos n veces (máximo 50). La variable `vuelta` dice cuál va (1, 2, …); con `"variable": "i"` se llama distinto. |
| `{"elegir": "pnjs", "guardar": "pnj", "si_vacia": [...]}` | Elige al azar de una lista del estado. Con `"filtro": "el.campos.subtipo == 'hilo'"` solo entre los que lo cumplen (`el` con sus campos completos) y con `"texto": "Hilos"` la línea mecánica dice ese nombre («Hilos al azar · d3: …»). Normalmente elige entre los no tachados; con `"tachados": true` entran también los tachados (ej. `"filtro": "el.cerrado"`: solo los tachados, para «Alguien vuelve» de Aventuras). |
| `{"buscar": "pnjs", "nombre": "{entrada.pnj}", "guardar": "pnj"}` | Busca por nombre en una lista (sin distinguir mayúsculas ni tildes). Guarda el elemento, o `null` si no está. |
| `{"buscar": "lugares", "id": "elegido", "guardar": "el"}` | Igual, pero por **id** (una expresión): sirve para recuperar el elemento que el jugador eligió en una pregunta con `opciones_de`. |
| `{"buscar": "lugares", "nombre": "{asent}", "subir": "dentro", "hasta": "tamano", "guardar": "pl"}` | Con `subir` (un campo que apunta a la misma lista) y `hasta` (otro campo): si el elemento encontrado no tiene `hasta`, sube por `subir` hasta el primero que lo tenga (de una posada, al pueblo donde está). Si ninguno lo tiene, guarda el encontrado. |
| `{"ubicar": "lugares", "de": "pl"}` | Te ubica en ese elemento (el 📍), como «Moverme acá»: revela las vecinas y agranda el mapa si hace falta. Un elemento sin código (una posada) te ubica en la casilla donde está («dentro de»). La lista tiene que tener `mapa`. |
| `{"capacidad": "lugares", "de": "asent", "guardar": "cap"}` | Cuánto entra en un elemento, según el `capacidad` que declara la lista (ver *1. Estado*). `de` es el elemento (de un `buscar`). Guarda `{ max, usados, libres, llena, ocupados }` (`ocupados` son los elementos de adentro, con sus campos), o `null` si el elemento no existe o todavía no tiene el campo del que sale el máximo (ej. el tamaño). Los tachados no cuentan. |
| `{"actualizar": "lugares", "elemento": "asent", "nombre": "{nom}", "campos": {"tamano": "tam"}, "notas": "…", "cerrado": "true"}` | Cambia un elemento que **ya existe** (el que dio un `buscar`): `nombre` nuevo (si no está vacío; si era «dónde estás», sigue siéndolo), `campos` (expresiones; lo que da `null` no se toca), `notas` (se suman en un cuadro aparte de la ficha, enlazado a esta tirada; ver `anotaciones`) y `cerrado` (`true` lo tacha —«libera» su lugar—, `false` lo reabre). `reemplazar_notas`: `{"de": "…", "por": "…"}` cambia ese texto exacto de sus notas, si está. Con `"en_diario": true`, la nota se ve además en el mensaje del diario («Nota de …», como una nota sugerida ya aceptada). Deja una línea mecánica salvo con `"silencioso": true`. No hace nada si el elemento no está. |
| `{"avanzar": "hilos", "elemento": "h", "cuanto": "1", "campo": "avance", "guardar": "a"}` | Mueve un campo `barra` de un elemento que **ya existe** (el de un `buscar`): `cuanto` suma o resta (expresión; por defecto 1) y `valor` lo fija; siempre queda entre 0 y el máximo. `campo` es opcional (por defecto, el primer campo `barra` de la lista) y acepta `{…}` (ej. `"campo": "{ck}"`; si queda vacío, vale el primero). Deja una línea mecánica («Hilos · Escapar: Avance 3 → 4 de 10») salvo con `"silencioso": true`. Si llega al máximo desde abajo y el campo declara `al_llenarse`, corre ese procedimiento (ver *1. Estado*). Guarda `{ antes, ahora, max, lleno }`, o `null` si el elemento no está. |
| `{"para_cada": "hilos", "variable": "r", "filtro": "r.campos.avanza == 'tirada'", "pasos": [...]}` | Corre los pasos una vez por cada elemento **sin tachar** de la lista (con sus campos completos, en `el` o en `variable`) que cumpla `filtro` (opcional; se llama así porque `si` es una condición de paso). Hasta 200 elementos. |
| `{"fijar": "estado.tension", "valor": "estado.tension + 1"}` | Cambia un valor del estado (respeta min/max) o una variable. |
| `{"agregar": "hilos", "nombre": "{texto}", "notas": "…", "campos": {"tipo": "'mazmorra'"}, "mencionar": true}` | Agrega a una lista, sin preguntar (a diferencia de `sugerir`). `campos` son expresiones (lo vacío no se anota); con `mencionar: true`, queda como el último mencionado de su lista (así, por ejemplo, el plano de una mazmorra recién anotada se enlaza con ella). |
| `{"sugerir": "pnjs", "nombre": "{n}", "notas": "{d.frase}", "campos": {"relacion": "rel"}}` | Propone anotar en una lista; el jugador lo acepta (y le pone nombre, si falta) con un clic. No frena el procedimiento. Si el nombre ya está en la lista, no se propone. `campos` (expresiones, opcional) precarga los campos. |
| `{"sugerir": "lugares", "nombre": "…", "aviso": "Si no la anotás, no aparece en el mapa."}` | Con `aviso` (plantilla), la propuesta muestra esa aclaración al lado de «Anotar». Con `pregunta` (plantilla), la propuesta dice eso en lugar de «¿Anotar en …?» / «¿Completar …?» (ej. `"pregunta": "¿Anotar el rasgo «{r.datos.corto}» en la casilla {pl.campos.codigo}?"`). |
| `{"sugerir": "lugares", "sobre": "pl", "nombre": "{nombre}", "campos": {"tamano": "'aldea'"}}` | Con `sobre` (expresión que da un elemento que **ya existe**, ej. el que devolvió un `buscar`), «Anotar» no crea uno nuevo: le pone ese nombre, esos campos y esas notas al elemento (así la casilla de terreno donde estás pasa a ser una aldea con nombre). La propuesta dice «Completar …». Si la expresión no da un elemento de la lista, se comporta como una sugerencia común. Con `"vaciar": "detalle, otro"` (nombres de campos separados por comas), «Anotar» además deja esos campos en blanco (ej. el detalle del rasgo anterior). |
| `{"llamar": "otro_proc", "con": {"tirada": "r.tirada"}, "guardar": "r"}` | Ejecuta otro procedimiento; `con` le pasa variables. Lo que deja (líneas, sugerencias, botones) va al mismo mensaje. |
| `{"reformular": "entrada.texto", "reglas": ["limpiar", "negar"], "guardar": "neg"}` | Reescribe un texto con las reglas de `reformulaciones` (ver abajo); `null` si alguna regla requerida no aplica. |
| `{"preguntar": "¿Mantuviste el control?", "opciones": [{"id": "si", "texto": "Sí"}], "guardar": "r"}` | Le pregunta al jugador (con opciones o texto libre: `"libre": true`; con `"omitir": "Sin comentario"`, ese es el texto del botón que responde vacío, que si no dice «Omitir»). Opcional: `"proponer": { "texto": "entrada.texto", "cantidad": 3, "tablas": { "intencion": "tabla", "parametro": "tabla" } }` → la interfaz muestra solo las `cantidad` opciones más cercanas a esa frase (primero lo ya corregido en frases parecidas, después las tablas cercanas por `temas` y `pistas`, y si faltan, las `opciones` fijas). `"opciones_de": "cap.ocupados"` suma botones armados con una lista de elementos (cada uno, con su `texto` o su `nombre`; la respuesta es su `id`, que se recupera con `buscar` + `id`). Con `"libre": true` además se puede escribir (devuelve el texto; vacío = «Omitir»). Al «Tirar de nuevo» una tirada, cada cartel de texto libre aparece con lo que se escribió en él la vez anterior (seleccionado: Enter lo repite). Cada opción fija puede traer `"aprender": { "intencion": "descripcion" }` (qué se recuerda si se la elige). `"otra": { "texto": "Otra tabla…", "ayuda": "…", "intencion": "tabla", "parametro": "tabla" }` suma un botón que abre la lista de todas las tablas; la elegida se tira (el `id` va en `guardar`, ej. `{ "llamar": "{op}" }`) y se recuerda para frases parecidas. Con `"intenciones": true` (lo usa la pregunta abierta), la lista es en cambio la misma que la de corregir la etiqueta (todas las intenciones por paquete, sin la que se está tirando): lo elegido cancela la pregunta, la frase se tira con esa intención y se recuerda como corrección. |
| `{"sugerir_nota": "hilos", "nombre": "{hilo.nombre}", "texto": "Se complicó."}` | Propone sumar una nota a un elemento que **ya existe** en la lista (en un cuadro aparte de su ficha, o en su registro si la lista lo tiene). El jugador ve el texto en un cuadro, lo cambia o le agrega lo que quiera, y lo acepta con «Anotar». Si el elemento no existe, no propone nada. No frena el procedimiento. Con `acciones` (ej. `[{"texto": "Anotar y avanzar", "procedimiento": "bas_avanzar", "entrada": {"cuanto": 1}, "si": "el.campos.subtipo != 'conflicto'"}]`) salen otros botones al lado de «Anotar»: anotan igual y después corren ese procedimiento sobre el elemento (le llega `entrada.lista` y `entrada.id`, más su `entrada`). `si` es una expresión con `el` (el elemento con sus campos); si no se cumple, o si el procedimiento no está cargado, el botón no sale. Con `nota_como` (ej. `"nota"`), lo escrito no se anota aparte: le llega al procedimiento como `entrada.<nota_como>` y queda dentro de la nota que él deje (una sola nota, ej. «“X” avanza: 2 de 10. Evento: …»); si el procedimiento no anota nada (ej. el hilo ya estaba lleno), se anota igual, aparte. Mientras la nota no se anota, el mensaje no aparece en «En el diario» de la ficha aunque nombre al elemento (tampoco si se descarta con ×). |
| `{"ayuda_evento": "nombre"}` | Pide mostrar un aviso de ayuda del paquete cuyo `cuando` sea `{ "evento": "nombre" }` (ver 7). No deja línea en el registro. |
| `{"botones": [{"texto": "…", "intencion": "id", "parametros": {"conflicto": "c.nombre"}}], "titulo": "Intercambio:", "clave": "'conflicto:' + c.nombre"}` | Deja una fila de botones debajo del resultado en el diario; cada uno lanza una `intencion` (como un atajo: queda con su etiqueta) o un `procedimiento`, con esos `parametros` (expresiones, se evalúan al correr el paso). Con `"por_eje": "tabla.eje"` y `"parametro": "probabilidad"`, en vez de `texto` se arma un botón por cada valor de ese eje (ej. de Casi imposible a Casi seguro). Con `"para_cada": "hilos"` en un botón, se arma uno por cada elemento sin tachar de esa lista (en `el`, o en `variable`), y su `texto`, `si`, `parametros` y `descripcion` lo ven (ej. `"texto": "+1 {el.nombre}"`, `"parametros": {"id": "el.id"}`). Cada botón acepta `si` (si no se cumple, no se agrega) y `descripcion` (se ve al pasar el cursor; si falta, el atajo del valor). Con `clave`, solo la **última** entrada del diario con esa clave muestra sus botones (las anteriores quedan sin ellos); un paso con la misma clave y sin botones (ej. todos con `si` falso) apaga los anteriores. Los parámetros de **mención** de la intención (ej. `conflicto`, `pnj`) guardan además el id del elemento: al apretar el botón se usa su nombre de ese momento, así un elemento renombrado después se sigue encontrando. Con `"plegado": true`, el grupo no se ve como fila: aparece cerrado, como un botón con su `titulo` al lado de «Pistas»; al abrirlo muestra `explicacion` (clave de texto o plantilla; párrafos separados por una línea en blanco y `**negrita**`) y debajo sus botones (puede no tener ninguno). Sirve para ayudas que no siempre hacen falta: ej. «Mejorar resultado» del Básico. Con `"con_texto": "¿Qué intentás? (opcional)"` (plantilla), debajo de los botones aparece un cuadro de texto con eso adentro: lo que escriba el jugador queda como su texto en la tirada que lanza el botón (arriba del resultado, como una pregunta escrita, y con eso sale en la ficha de lo que nombra); vacío, el botón funciona igual. Ej. los botones de intercambio de los conflictos del Básico. (Sin formulario en el editor: se escribe en **Avanzado (JSON)**.) |
| `{"ofrecer": "mz_pasa_algo", "parametros": {"probabilidad": "opciones.mz_prob_sala"}, "aviso": "mz.aviso_probabilidad"}` | Suma a la tirada otra de esa `intencion` que el jugador elige antes de ver el resultado: la entrada del diario queda **retenida** (lo que salió, oculto) y muestra los selectores de esa intención con los `parametros` (expresiones, evaluadas ahora) ya elegidos, más «No hacer esta tirada». Al apretar «Tirar» se corre lo elegido y su resultado se suma a la misma entrada, después de lo demás: todo aparece junto. `aviso` (clave de texto o plantilla) va debajo de la elección. Si la misma tirada ofrece dos veces la misma intención, queda la última. Si se retiene otra tirada antes de apretar «Tirar», la anterior se muestra como está (sin lo ofrecido). En una mazmorra generada, lo ofrecido se guarda con lo generado y se elige al revelarlo (al llegar), no al generar. Ej.: «¿Pasa algo?» al entrar en una sala o una casilla. |
| `{"decir": "clave_de_texto"}` | Agrega una línea a la respuesta, usando los textos. `"tipo": "mecanico"` o `"narrado"`. |
| `{"escena": "abrir", "tipo": "alterada", "expectativa": "{exp}"}` / `{"escena": "cerrar"}` | Abre o cierra una escena en el diario. |
| `{"contexto": "Título {escena.numero}", "borrador": "texto", "avisar": "clave"}` | Ofrece al jugador anotar una **nota de contexto** nueva (ver abajo) en una ventana donde puede editar título y texto, o omitirla. `borrador` (opcional) es el texto inicial, con `{expresiones}`. (Hasta el 2026-12-02, `borrador: "escena"` armaba un resumen de la escena; se sacó: la nota de la escena ya muestra sus cuadros.) `avisar` (opcional) es la clave de un texto que se dice si se guardó. Sin interfaz que lo soporte, no hace nada. |
| `{"devolver": "a.texto + ' / ' + s.texto"}` o `{"devolver": {"texto": "…", "accion": "a.texto"}}` | Valor (o varios, con nombre) que recibe quien lo llamó con `llamar` + `guardar`. |

- **Que lo importante no quede solo en la tirada.** Las tablas encadenadas (`luego`) y las tablas sueltas solo dejan su línea mecánica. Para que también estén en el texto, el paso `tirar` acepta:
  - `"narrar": true` → agrega una línea **narrada** con el texto del resultado (con el campo `rotulo` de la tabla como prefijo, si lo tiene: `"rotulo": "Trampa"` → «Trampa: Techo que se derrumba»). O `"narrar": "clave o plantilla"` (ej. `"Material: {x.texto}"`), que ve lo guardado.
  - `"sin_luego": true` → no encadena todavía lo que dice el resultado; el paso `{"seguir": "r"}` lo corre después. Sirve para contar primero lo que ya se sabe (ej. tirar las medidas de un pasillo) y recién después seguir con lo encadenado. Las líneas salen en el orden en que se resuelven.

### Mapa de mazmorra: paso `colocar`

El motor (`js/mazmorra.js`) dibuja un plano de cuadrados donde crecen salas, pasillos y escaleras; el paquete solo dice qué colocar. Todos los campos (menos `colocar`) son expresiones; no tira nada. Se mira desde el botón «Mapa de mazmorra» de la sección con mapa (Lugares).

  - En las expresiones, `plano` es el mapa donde se va a colocar lo próximo (null si no hay): `plano.salidas` (salidas sin explorar), `plano.otras_salidas` (las mismas, sin contar la que se está usando ahora), `plano.salas` (las de este nivel), `plano.salas_total` (las de todos los niveles), `plano.del_mapa` (verdadero mientras el generador del mapa dibuja su entrada), `plano.raiz` (el nombre del mapa de entrada de esa mazmorra: los otros niveles tienen otro nombre), `plano.lugar` (el id del lugar al que está atado, «» si todavía no se anotó; sirve para un `buscar` por `id` y leer datos de la ficha, ej. el tipo de mazmorra), y `plano.resumen` y `plano.datos` (lo que guardó `colocar: nuevo` al abrir la mazmorra; `{}` y «» si nada). Sirve, por ejemplo, para volver a tirar una sala o un pasillo que cerraría la mazmorra antes de tiempo.
  - `{"colocar": "nuevo", "nombre": "{texto}"}` → abre un mapa nuevo (queda como el actual). Si se coloca algo sin mapa, se abre uno solo. Opcionales: `resumen` (plantilla: la línea bajo el nombre del plano, ej. «Tipo: Cripta · Tamaño: Chica (de 5 a 10 salas)») y `datos` (`{ "salas": "estado.mz_salas" }`: cada valor es una expresión; quedan en el mapa y se leen con `plano.datos`, ej. para que «Generar» use la cantidad de salas que salió al crearla). Si se cambian las notas de la ficha, las de antes quedan en `plano.datos.notas_antes`.
  - `{"colocar": "datos", "datos": {…}, "resumen": "…"}` → suma datos a los de la mazmorra actual y, si viene `resumen`, cambia esa línea. No dibuja nada.
  - `{"colocar": "sala", "forma": …, "ancho": …, "alto": …, "salidas": …}` → ancho × alto en cuadrados (si falta `alto`, es cuadrada de lado `ancho`); `salidas` cuenta la de entrada (0 = no se sabe). La silueta sale del texto de `forma` (circular, triangular, pentagonal, hexagonal, octogonal, trapezoidal, cueva o irregular; si no, rectángulo).
  - `{"colocar": "pasillo", "largo": …, "giro": "izq"|"der", "lado": "izq"|"der", "cruce": "4"|"T", "ciego": …}` → tira de `largo` cuadrados; `giro` al final; `lado` agrega una salida lateral (con `"por_lado"` verdadero, lo próximo sale de esa salida —ej. una puerta en la pared— y la de adelante queda pendiente); `cruce` un cruce de 4 caminos o una T; `ciego` no deja salida hacia adelante.
  - `{"colocar": "escalera"}` y `{"colocar": "puerta"}` → un cuadrado con escalera / una puerta en el borde por donde se viene.
  - `{"colocar": "secreta"}` → un pasaje escondido: suma una salida secreta (violeta en el plano) en una pared de la última sala o pasillo, en el medio de la pared que queda más lejos de sus otras salidas y puertas (con lugar afuera). No mueve de dónde sale lo próximo, salvo que no hubiera ninguna salida (ej. un pasillo sin salida). Al usarla, su puerta también queda secreta (violeta, con hoja aunque dé a un pasillo). Al generar la mazmorra entera, lo de detrás de un pasaje secreto se genera antes que lo demás. El paquete Exploración lo usa cuando el contenido de la sala o el pasillo trae `"datos": {"secreta": true}`.
  - `{"colocar": "nivel", "cambio": "-1"}` → lo que sigue está en otro nivel (`cambio` niveles arriba si es positivo, abajo si es negativo). Cada nivel es un plano aparte («Nombre · nivel −1»), que se abre la primera vez y queda como el actual; empieza con una escalera de llegada, unida a la que se acaba de colocar, y su salida hacia adelante es de donde sale lo próximo. Si el plano de ese nivel ya existía, la llegada va en un lugar libre a la derecha de lo dibujado (el jugador la arrastra adonde corresponda). Deja una línea («Plano: lo que sigue se dibuja en…»; `"silencioso": true` la saca). Los otros niveles usan las tiradas sugeridas del lugar de la mazmorra, y `plano.otras_salidas` cuenta las salidas de todos sus niveles.
  - Cada cosa se coloca junto a la salida que se está usando (la última; el jugador puede elegir otra en el mapa) y deja sus salidas sin usar. Si cae sobre algo ya dibujado, queda marcada y avisa. No deja línea en el registro.
  - **Sin choques:** una sala que chocaría con algo ya dibujado busca lugar libre sin soltarse de la puerta (se corre a lo largo de la pared y, si hace falta, se aleja con un pasillo corto, hasta 18 m) y avisa; un pasillo se acorta hasta lo que lo frena; un pasillo o escalera que empieza contra algo ya dibujado no se dibuja. Solo si no hay lugar posible la sala queda marcada como superpuesta. Las salidas que dan contra algo ya dibujado no se dejan.
  - Las salidas de una sala se reparten por las paredes (fondo, izquierda, derecha) que tienen lugar libre afuera. **La puerta elegida se respeta siempre:** no se cambia de puerta aunque no haya lugar (la sala queda superpuesta para acomodarla a mano).
  - **Varias mazmorras:** con `mapa.mazmorra: {"campo": "tipo", "valores": ["mazmorra"]}` en la lista del mapa (Lugares), los elementos con ese valor tienen su propio plano. La ficha muestra «Plano de la mazmorra» con el botón para abrirlo, y cuando uno de esos lugares pasa a ser «lo último mencionado» las tiradas de sala y pasillo se dibujan en su plano (si todavía no lo tiene, se abre). Un mapa que abrió «Mazmorra nueva» se ata solo al lugar anotado con el mismo nombre.
  - **Generar la mazmorra entera** (opcional): `mapa.mazmorra.generar: { "procedimiento": "mz_generar", "desde": { "sala": "mz_tras_puerta", "pasillo": "mz_pasillo", "escalera": "mz_tras_puerta" }, "tope": 60, "avanzar": [] }`. Suma al plano el botón **Generar**. `procedimiento` se corre una vez y devuelve `{ salas }` (cuántas salas tiene la mazmorra en total; 0 = sin límite, hasta `tope`) y, si quiere, `mz_tipo` (le llega a cada tirada como `entrada.mz_tipo`). Después el motor arma todo lo que falta desde cada salida sin usar, en todos los niveles: corre el procedimiento de `desde` según de qué sale (sala, pasillo, escalera; si falta, el de `sala`). Nada se superpone: lo que no entra se vuelve a tirar (hasta 4 veces), y si no hay caso se rehace también la tirada que abrió esa salida (hasta 2 veces); una salida que da justo contra algo ya dibujado se une con una puerta. Al llegar a las salas, las salidas que quedan se cierran. Lo generado queda **oculto**: cada salida pendiente se revela al tocarla en el plano o al correr uno de los procedimientos de `desde` (o de `avanzar`) con el plano en esa mazmorra; en lugar de tirar, va al diario lo que había dicho la tirada al generar. Una vez generada, el botón pasa a **Revelar** (se ve todo; lo no explorado, apagado) / **Ocultar**. Se guarda en el plano de entrada (`gen`); no se deshace de a pedazos.
  - **Puntos de interés en la mazmorra** (opcional): `mapa.mazmorra.puntos: { "campos": { "tipo": "locacion" }, "dentro": "dentro" }`. Un lugar que se anota mientras estás en una mazmorra (el último lugar mencionado es la mazmorra, o algo ligado a ella; vale también para un plano interior) queda con esos `campos`, «dentro» de la mazmorra (`dentro`: el campo que nombra el lugar de afuera; si falta, el de `capacidad.dentro`, o «dentro») y ligado a la sala, pasillo o escalera donde «Estás acá». Si ya trae otro valor en esos campos, no se toca. Pasa con la sugerencia de anotar, con «##Nombre» y con el «+» del panel (no con lo que anota un procedimiento). En el plano, lo ligado se ve en dorado (el nombre al pasar el mouse, y en la ficha de la sala, con «Abrir ficha»); en la ficha del lugar, «Sala en el plano de…» deja elegir otra (de las ya vistas; una sala puede tener varios) y «Ver en el plano». Se guarda en el elemento del plano (`puntos`: ids de lugares), así «Deshacer» y «Quitar del mapa» se lo llevan; un lugar borrado deja su sala. Un punto de interés dentro de una mazmorra o de otro interior no ofrece plano interior propio.
  - **Aspecto del plano** (opcional): `mapa.mazmorra.estilos: { "campo": "mz_tipo", "defecto": "piedra", "valores": { "cueva": "cueva", "mina": "cueva" } }`. Según ese campo de la ficha del lugar del plano, el motor lo dibuja con paredes gruesas de bloques de piedra (`piedra`) o con borde irregular y rayado por fuera (`cueva`); sin `estilos`, o si el valor no está en la lista, vale `defecto` (y si falta, piedra). En los dos, piso con grilla, pasillos con su ancho real, escaleras con peldaños y puertas como una hoja atravesada en la pared.
  - **Plano de un asentamiento** (opcional): `mapa.asentamiento: { "texto": "Plano del asentamiento", "ayuda": "…", "campo": "tamano", "terreno": "terreno", "tamanos": { "pueblo": { "lado": 30, "casas": 70, "calles": 3, "ramales": 4, "manzanas": 0.3, "plaza": 2.4, "cultivos": 5, "muelles": 3 }, … }, "terreno_defecto": { "arboles": 0.2 }, "terrenos": { "costa": { "agua": true, "arboles": 0.12 }, "desierto": { "arboles": 0.03, "rocas": 0.03, "cultivos": 0.4, "colores": { "fondo": "#e2d3a4" } }, … }, "colores": { "fondo": "…", "agua": "…", … } }`. Un elemento cuyo `campo` (el tamaño) tiene un valor de `tamanos` muestra en la ficha **🏘 Generar plano** (después, **Abrir el plano**). El motor (`js/asentamiento.js`) reparte en una grilla de `lado` × `lado` cuadrados: agua de un lado si el terreno (campo `terreno`) tiene `agua` (con `muelles`), una plaza de radio `plaza`, `calles` principales (1 a 4) desde la plaza, `ramales` de costado, `casas` a lo largo de las calles (con `manzanas` entre 0 y 1, también el fondo de las manzanas cerca del centro), `cultivos` (multiplicado por el `cultivos` del terreno), y `arboles`, `rocas` y `charcos` (fracciones del pasto) según el terreno; `carpas: true` dibuja carpas en vez de casas y `muralla: true` rodea el centro con una muralla. Los **espacios para puntos de interés** son tantos como la `capacidad` de la lista para ese tamaño (ver «Capacidad»): edificios destacados, numerados desde la plaza hacia afuera. `colores` (y los `colores` de cada terreno, que pisan a los generales): `fondo`, `agua`, `agua_media`, `agua_honda`, `orilla`, `calle`, `calle_borde`, `cultivo`, `cultivo_raya`, `arbol`, `arbol_borde`, `arbol_luz`, `techo`, `techo_borde`, `destacado`, `destacado_borde` (espacio libre), `ocupado`, `ocupado_borde`, `ocupado_texto` (espacio con un punto de interés; el número va encima), `resalte` (el aro del espacio que se quiere ver), `carpa`, `carpa_borde`, `roca`, `roca_borde`, `charco`, `muralla`, `muralla_borde`, `muelle`, `muelle_borde`, `texto`. El plano se guarda en la partida (`datos.asentamientos.planos`), uno por lugar; **🎲 Otro plano** lo vuelve a tirar. **Puntos de interés en el plano:** los lugares (de la misma lista) cuyo campo `dentro` (el de `capacidad.dentro`) nombra al asentamiento ocupan cada uno un espacio (`plano.espacios` = `{ número: id del lugar }`): al anotarlo toma uno libre al azar, al generar el plano se ubican los que ya estaban, y un lugar tachado (✓) o borrado libera el suyo (un tachado lo recupera al destacharlo si nadie lo tomó). Desde la ficha del punto se elige otro espacio (si está ocupado, se intercambian); en el plano, un clic en un espacio ocupado abre su ficha. Si el tamaño del asentamiento cambia, el plano queda como estaba y la ficha avisa; **Otro plano** lo rehace y vuelve a ubicar todos.
    - **Plano interior de un punto de interés** (opcional; parte 3, 2026-12-12): `mapa.asentamiento.interiores: { "campo": "loc_tipo", "escala": 1.5, "medidas": { "grande": 20, "mediana": 12, "chica": 6 }, "ajuste": { "aldea": -1, "ciudad": 1, … }, "procedimiento": "int_habitacion", "defecto": "otro", "ayuda": "…", "tipos": { "posada": { "cantidad": "3-5", "siempre": [ { "nombre": "Salón común", "tamano": "grande" }, { "nombre": "Cocina" } ], "pueden": [ { "nombre": "Despensa", "tamano": "chica" }, { "nombre": "Cuarto", "varias": true } ], "pisos": [ { "nivel": 1, "prob": 0.7, "cantidad": "2-4", "siempre": […], "pueden": […] }, { "nivel": -1, "prob": 0.4, "cantidad": "1", "siempre": [ { "nombre": "Bodega", "tamano": "grande" } ] } ] } } }`. Lo pueden tener los elementos de la lista en los que se ve `campo` (según `mostrar`; ej. el tipo de locación, solo en las locaciones): su ficha muestra **«Generar plano interior»** (después, «Abrir» y «Otro interior», que pide confirmar), y el **clic en su espacio** del plano del asentamiento lo abre o, si no tiene, pregunta si generarlo (si no, abre la ficha y no vuelve a preguntar por ese lugar). La receta es la del valor de `campo` (vacío: lo que dicen las notas, ver `desde_notas`; si no, la de `defecto`). La cantidad de habitaciones de cada piso es su `cantidad` (un rango) más el `ajuste` del tamaño del asentamiento donde está (subiendo por «dentro de»), como mínimo 1: van las de `siempre` en orden (la primera es la de entrada) y se completa con `pueden` al azar (las que no dicen `varias`, una sola vez). Cada piso de `pisos` sale con su `prob` (nivel 1 = planta alta, −1 = sótano…). `tamano` (`grande`, `mediana`, la que falta, o `chica`) es cuántos cuadrados ocupa según `medidas`; cada cuadrado son `escala` metros. El motor (`js/interior.js`) da al edificio las proporciones del espacio que ocupa en el plano del asentamiento (sin plano, cuadrado), lo divide en habitaciones rectangulares pegadas (de al menos 2 cuadrados de lado), pone la puerta de la calle en la de entrada (del lado que da a la calle o la plaza), une las demás con puertas (cada una con otra ya alcanzable) y deja las escaleras en un rincón, en el mismo cuadrado en los dos pisos. Se guarda como un plano de mazmorra (con `interior: { escala, tipo }` y `gen`): misma ventana, «Estás acá», niveles y Revelar / Ocultar, dibujo de interior (piso de madera, paredes finas). Está **generado y oculto** desde el principio: se ve la de entrada y cada habitación se revela al tocar su puerta (o la escalera). Al generar se corre `procedimiento` una vez por habitación con `entrada.habitacion` (el nombre; si se repite, numerado), `entrada.medidas` (ej. «6 × 4,5 m»), `entrada.entrada` (si es la de entrada), `entrada.lugar`, `entrada.ficha_lista` y `entrada.ficha_id` (así «Crear un PNJ» lo deja en ese lugar): lo de la entrada va al diario al generar, y lo de cada una de las otras, al revelarla. «Rehacer las mazmorras» no toca los planos interiores; si se borra el lugar, se borra su interior.
  - Una tabla con `procedimiento` que solo hace `{"tirar": "la_tabla", "narrar": true}` hace que pedirla directamente (ej. «Abro la puerta») también quede narrada.
- Lo que guarda `tirar` es la entrada que salió (`id`, `texto`, `nota`, `datos`…) más `tirada` y `celda`; en las cruzadas, también `ejes` con el texto de cada coordenada (ej. `r.ejes.actitud` → "Amistosa").
- Las tiradas (`tirar`, `dado`, `elegir`) y los cambios de estado agregan solas una **línea mecánica** visible (ej. `Foco del evento · d100: 40 → …`). Con `"silencioso": true` no se muestra.
- Variables siempre disponibles: `entrada.*` (lo que entendió el intérprete: `texto`, `probabilidad`, menciones…), `estado.*` (valores y listas), `opciones.*`, `escena.*` (`numero`, `abierta`, `tipo`, `expectativa`) `ultimo.*` (el último nombre mencionado de cada lista, ej. `ultimo.lugares`) y `aqui.*` (dónde estás en el mapa de cada lista, el 📍). En una tirada que viene de una intención, `ultimo.<lista>` vale **lo que dice su etiqueta** para los parámetros de mención con `ultimo: true` (si elegiste «Sin PNJ», `ultimo.pnjs` es null en esa tirada), salvo que la tirada misma nombre otro.
- `llamar` corre el otro procedimiento con variables propias (no ve las de quien lo llama, salvo `entrada`).
- Un procedimiento puede declarar `nombre` y `sinonimos`: así se lo puede pedir por nombre ("tirá descripción").

## 4. Opciones

Variantes del jugador, configurables por partida, sin tocar código.

```json
"opciones": {
  "significado_evento": { "texto": "Significado de los eventos", "tipo": "procedimiento", "valor": "significado_acciones" },
  "relanzar_nada":      { "texto": "Giro 'Nada' → volver a tirar", "tipo": "si_no", "valor": true }
}
```

Tipos: `si_no`, `numero`, `texto`, `procedimiento`, `tabla`, `eleccion` (con `"valores": [...]`) y `pesos`.

- `pesos`: un número por cada entrada de una tabla por pesos. Se usa con `pesos_opcion` en esa tabla (ver 2a). En Opciones se ve un cuadro por entrada; una entrada en 0 no sale, y si todas quedan en 0 valen los pesos del paquete.

  ```json
  "pesos_temas": { "texto": "Peso de cada tema", "tipo": "pesos", "tabla": "temas", "valor": { "accion": 2, "misterio": 2 } }
  ```

## 5. Textos (plantillas y gramáticas)

Cada clave tiene una o varias variantes, y se elige una al azar. Con `{expr}` se insertan valores; con `{>clave}` se expande otra clave.

```json
"textos": {
  "resp.si":     ["Sí.", "Así es.", "Efectivamente, sí."],
  "resp.si_exc": ["Sí, y más de lo que esperabas.", "{>resp.si} Y con creces."],
  "evento.resumen": ["Evento: {foco.texto}{pnj ? ' → ' + pnj.nombre : ''} — {significado.texto}"]
}
```

### Reformulaciones (responder con las palabras del jugador)

Conjuntos de reglas de texto para reescribir lo que escribió el jugador (ej. "¿Puedo abrir la puerta?" → "podés abrir la puerta" → "no podés abrir la puerta"). Son contenido: dependen del idioma, así que van en el paquete.

```json
"reformulaciones": {
  "persona": { "modo": "todas", "reglas": [ { "palabra": "puedo", "a": "podés" }, { "palabra": "me", "a": "te" } ] },
  "negar":   { "modo": "primera", "requerida": true, "reglas": [ { "de": "^hay algo(?![\\p{L}])", "a": "no hay nada" } ] }
}
```

- `palabra`: palabra completa; `de`: expresión regular. Nunca distinguen mayúsculas. `a` admite `$1`, etc.
- `modo: "todas"` aplica todas las reglas; `modo: "primera"` aplica solo la primera que coincide.
- `requerida: true`: si ninguna regla coincide, el resultado es `null`; el procedimiento usa entonces un texto genérico.
- `inicial: "minuscula"`: pasa a minúscula la primera letra, salvo que el texto empiece con un nombre de alguna lista (ej. "Brakk").

## 6. Intérprete (entender el texto libre)

Reglas por patrones: expresiones regulares en minúscula, sin tildes y con el apóstrofo recto `'` (el motor normaliza el texto antes de compararlo).

Van en el `idioma` del paquete. Lo que el motor entiende por su cuenta depende del idioma de la partida: las intenciones que agrega si el paquete no las trae (`abierta`: «qué…», «what…»; `tabla`: «tirar…», «roll…»), las palabras que no cuentan para buscar parecidos y las correcciones aprendidas, que se guardan aparte para cada idioma.

```json
"interprete": {
  "por_defecto": "pregunta",
  "intenciones": [
    { "id": "pregunta", "texto": "Pregunta sí/no", "procedimiento": "pregunta_oraculo",
      "patrones": ["\\?\\s*$", "^(hay|es|esta|estan|son|tiene|puedo|me)\\b"],
      "parametros": { "probabilidad": { "eje": "oraculo.probabilidad", "defecto": "50_50" } } },
    { "id": "escena", "texto": "Nueva escena", "procedimiento": "inicio_escena",
      "patrones": ["^(nueva escena|escena)\\b[:\\s]*"], "parametros": { "expectativa": { "resto": true } } }
  ]
}
```

- Cada patrón que coincide suma `peso` (1 por defecto); gana la intención con más puntos. Si ninguna coincide, se usa `por_defecto`.
- La intención `nota` (anotar en el diario sin tirar) existe siempre.
- Tres intenciones son **del programa**, no de un paquete, y existen siempre (si un paquete define una con el mismo id, gana el paquete):
  - `nota`: anotar en el diario sin tirar.
  - `abierta` (**Pregunta abierta**): el texto es una pregunta (empieza con qué, cómo, dónde, quién, cuándo…) pero ninguna intención de los paquetes lo reconoce con suficiente convicción. Pesa 2 y en un empate pierde, así que cualquier intención de un paquete con más patrones coincidentes la desplaza. **No tira nada sola:** le pregunta al jugador cómo responderla, ofreciendo las intenciones marcadas `ofrecer_en_abierta: true`, las tablas más cercanas a la frase (lo corregido antes, los `temas` y las `pistas`) y «Otra…», que abre la misma lista de intenciones que la de corregir la etiqueta.
  - `tabla` (**Tirar en una tabla por nombre**): «tirá en olores» con cualquier tabla de los paquetes activos. Es `oculta: true`: no aparece en el desplegable de intenciones (una intención `oculta` solo se ve si ya es la elegida); la pregunta abierta la usa para recordar qué tabla elegiste.
- `literal: true` en una intención: se reconoce solo por sus `patrones` sobre el texto tal cual y no compite con las demás intenciones. Al escribirla no se le quitan los atajos de los ejes (un `+` o un `-` son parte de lo escrito) ni se aplican frases aprendidas. Ej. en el Básico, las tiradas de dados: patrón `^\"` y un parámetro `resto` con lo que sigue (`\"1d7+2d4+3`).
- `convencion: { escribir, descripcion, ejemplo }` en una intención: suma una fila a la ventana **Atajos y convenciones** (el botón **?**). `escribir` es lo que se muestra, `descripcion` admite HTML simple y `ejemplo` (opcional) es lo que queda en el cuadro de texto al tocar la fila.
- `ofrecer_en_abierta: true` en una intención: la pregunta abierta la ofrece como botón (con su `texto`). Ej. en el Básico: «Describir algo» y «¿Qué pasa o qué hace?».
- `entera: true` en una intención: si el mensaje completo se toma como esa intención, no se separa en nota + pregunta (lo que se hace con «Ok, estoy en un coliseo, ¿soy un peleador?»). Ej. en el Básico, «intercambio ¿llego al bote? +» es un solo intercambio. (Sin formulario en el editor: se escribe en **Avanzado (JSON)**.)
- Si el mismo atajo de eje está en varias tablas (ej. `+` en la probabilidad de dos oráculos), al escribirlo vale para todas: cada intención toma el valor del eje que usa.
- `recordar: true`: la respuesta queda guardada; si se vuelve a preguntar lo mismo (ignorando mayúsculas, tildes, puntuación y lo que va entre paréntesis), se ofrece usar la respuesta anterior.
- `procedimiento` puede ser una plantilla con los parámetros, ej. `"{tabla}"`.
- Tipos de `parametros`:
  - `eje`: busca en el texto los `sinonimos` de los valores de ese eje (gana el más largo, así "muy probable" le gana a "probable"). Si un valor no tiene `sinonimos`, se usa su `texto`.
  - `resto`: el texto que sigue a lo que coincidió con el patrón ("Nueva escena: *llegamos al puerto*").
  - `mencion: "@"`: el primer nombre mencionado con ese marcador.
    - Con `sin_marca: true`, si no hay marca también vale un nombre de esa lista escrito sin `@` ("hablo con Brakk") o lo que capture un patrón de sugerencia de esa lista ("hablo con el herrero" → herrero).
    - Con `ultimo: true`, si no se encontró ningún nombre, vale el último mencionado de esa lista ("¿Y qué me cuenta?").
    - Con `aqui: true` (junto con `ultimo`), primero vale dónde estás en el mapa de esa lista (el 📍); si no hay, el último mencionado. Con `subir` y `hasta` (como en el paso `buscar`), sube de lo que haya hasta el primero que tenga ese campo (ej. `"subir": "dentro", "hasta": "tamano"`: de una posada, a su pueblo).
    - Con `filtro: { "campo": "subtipo", "valores": ["conflicto"] }` (junto con `ultimo`): si el último mencionado de la lista no cumple eso, vale el más nuevo sin tachar que sí (ej. «intercambio» va al último **conflicto** aunque después se haya nombrado un hilo).
    - Con `editable: true`, la etiqueta muestra un selector con los nombres de la lista para corregirlo.
  - `catalogo: true`: una tabla o un procedimiento nombrado en el texto (por `nombre` o `sinonimos`).
    - Con `grupo: "Palabras al azar ·"`, la etiqueta solo ofrece las tablas cuyo `grupo` empieza con ese texto (y ningún procedimiento). También puede ser una lista de comienzos: `["Palabras por tema · ", "PNJ"]` (así lo usa Palabras por tema, para ofrecer también las palabras de personajes del paquete PNJ). El editor muestra solo el formulario para un texto: una lista se cambia en **Avanzado (JSON)**.
    - Con `obligatorio: true`, ese selector hay que completarlo antes de tirar con un atajo (ej. la tabla, el lugar buscado).
    - Con `temas: true`, en cambio, la tabla cuyo `temas` coincide con el texto. Gana el tema que aparece primero en la frase (cuenta dónde empieza el primer grupo entre paréntesis del patrón); si empatan, el más largo. Así "¿Cómo es el animal del bosque?" → animal, y "¿Cómo es la casa noble?" → casa noble (no casa). Un patrón cuyo grupo empieza al principio de la frase gana siempre (sirve para la forma de la pregunta: "¿Cómo se llama…?").
- Tirada lanzada con un **atajo** (`atajos`):
  - El tipo de tirada no se puede cambiar (en lo escrito a mano, sí, para corregir una mala interpretación).
  - Si la intención tiene selectores sin `defecto`, el atajo **no tira todavía**: el diario muestra los selectores y un botón «Tirar». Si hay un único selector y es `obligatorio`, tira apenas se elige.
  - Con `"elegir_antes": true` en el atajo (o en una acción de la ficha o del mapa que use `intencion`), tampoco tira todavía aunque todo tenga valor: muestra los selectores con el valor ya elegido (el de `parametros` o `entrada` del atajo, si no el `defecto` de la intención) y el botón «Tirar». Sirve para que el jugador confirme o cambie, por ejemplo, la probabilidad. Ej. `{ "texto": "Descansar", "intencion": "ex_campamento", "parametros": { "probabilidad": "casi_imposible" }, "elegir_antes": true }`. Con `"aviso": "texto"` el cartel suma ese texto debajo de la indicación (ej. qué cosas pueden cambiar la probabilidad sugerida); desaparece al tirar, junto con el cartel. Un parámetro puede traer `"defecto_opcion": "id_de_opcion"`: al lanzar un atajo, una acción de ficha o del mapa sin valor propio para ese parámetro, el selector arranca con lo que valga esa opción en la partida (si no, con su `defecto`). El atajo o la acción pueden cambiar qué opción se usa con `"defecto_opcion": { "parametro": "otra_opcion" }` (ej. el «¿Pasa algo?» de una casilla de mar usa `vj_prob_evento_mar`).
  - Una vez tirada, la etiqueta queda como texto y trae «Tirar de nuevo» (otra tirada con los mismos datos, debajo; la anterior se conserva). Una intención con `repetible: false` (ej. nueva escena, fin de escena) no lo muestra.
  - Con `solo_grupo: "Palabras al azar · Sentidos"` en el atajo, el selector de catálogo ofrece solo las tablas de ese `grupo` exacto, y la etiqueta usa ese texto como título.
- `temas: true` en una intención: además de sus `patrones`, cuentan los `temas` de todas las tablas (cada uno que coincide suma `peso`).
  - `vacio`: cómo se llama en la etiqueta la opción "sin valor" (ej. "Relación guardada", "Actitud al azar"). Si está, esa opción se ofrece siempre, así se puede volver a ella.
  - Un valor de eje con `"sinonimos": []` nunca se toma del texto (solo de la etiqueta, un atajo o la ficha).
- `atajos`: acciones de un clic, ej. `{ "texto": "Evento aleatorio", "intencion": "evento", "descripcion": "Tira un evento aleatorio.", "destacado": true }`.
  - Los atajos (y las tablas, por nombre y sinónimos) también se piden escribiendo **`$Nombre`** al principio del mensaje (ej. `$Buscar lugar`); al escribir `$` se abre una lista para autocompletar. Si dos atajos se llaman igual, vale el del último paquete. Esto es de la interfaz: no hace falta declarar nada.
  - Los atajos de cada paquete van en un menú con su `nombre_corto`, debajo del diario. Cada uno muestra su `descripcion` (la del atajo, o si falta la de la intención).
  - En una `descripcion` (de atajos y de acciones de la ficha), **`[[Nombre]]`** marca el nombre de otra tabla, botón o tirada: el menú (y la lista **? Qué hace cada uno**) lo muestra en color; en los carteles al pasar el mouse sale sin las marcas. Ej. `"Tira la [[Dificultad]] y, si el oráculo dice que sí, la [[Dinámica del encuentro]]."`. Es solo para leer: no se valida que el nombre exista.
  - Debajo de cada atajo, el menú agrega solo un desplegable **«Qué tira (n)»** (cerrado; se abre sin lanzar el atajo) con fichas: las tablas que tira el procedimiento del atajo (o el de su intención) y los procedimientos que llama (con borde punteado: tiran sus propias tablas), en orden y sin repetir; lo que está dentro de un `si`, un `si_vacia` o el `luego` de una entrada lleva «a veces». Sale de leer los pasos sin correrlos (`N.tiradasDe` en `js/motor.js`): los ids con `{opciones.x}` se resuelven con las Opciones de la partida y los demás `{…}` no se muestran. En los botones fijados en la barra va en el cartel al pasar el mouse.
  - En vez de `intencion`, un atajo puede llamar directo a un `procedimiento`. Con `grupo`, los atajos seguidos del mismo grupo van bajo un subtítulo dentro del menú (ej. "Mazmorra").
  - El jugador puede fijar cualquier atajo como botón suelto en la barra (☆). Mientras no haya elegido ninguno, se fijan los que tienen `"destacado": true`.
- `@Nombre` y `#lugar` los resuelve el motor con las listas que declaran `mencion`. Si no existe, ofrece agregarlo.
- El jugador siempre ve lo interpretado (intención, probabilidad…) como etiqueta editable en el diario: si la cambia, se vuelve a tirar y la tirada anterior queda tachada. (Opcionalmente, puede pedir confirmar antes de tirar.)

### Atajos y fichas

- Un valor de eje puede tener `atajo` (uno o una lista): si el jugador lo escribe como palabra suelta ("¿Hay guardias? ++"), ese valor se usa en todo parámetro de ese eje, y el atajo se quita del texto. Lo escrito gana sobre los `sinonimos`.
- `fichas: "tabla.eje"` (en `interprete`): muestra los valores de ese eje en un desplegable junto al cuadro de texto. El valor elegido vale para el próximo mensaje que use ese eje; un atajo escrito gana sobre él. Cada opción muestra su `texto` y su `atajo`.

### Sugerencias de anotación

```json
"sugerencias": [
  { "lista": "lugares", "patron": "\\b(?:estoy|estamos)\\s+en\\s+(?:(?:un|una|el|la)\\s+)?([a-z]+)" }
]
```

- Si el patrón (sobre el texto normalizado) coincide, se propone anotar en `lista` lo capturado por el primer grupo, con las mayúsculas y tildes que escribió el jugador ("estoy en un coliseo" → Lugares: coliseo).
- También se proponen las menciones (`@`, `#`) que no están en su lista, y lo que pidan los pasos `sugerir`.
- Nada se agrega solo: el jugador acepta con un clic (y puede corregir el nombre) o descarta.

### Lo que el motor resuelve solo (no depende del paquete)

- **Notas**: un mensaje que empieza con la marca de nota (por defecto `//`), o enviado con Ctrl+Enter o el botón *Nota*, no se tira: queda en el diario colgado de la tirada anterior. Si la marca elegida es `#` o `@`, tiene que ir seguida de un espacio para no confundirse con una mención.
- **Afirmación + pregunta**: en "Ok, estoy en un coliseo, ¿soy un peleador?", lo de antes de la pregunta se guarda como nota y se tira solo la pregunta.
- **Correcciones aprendidas**: cuando el jugador cambia la intención o la tabla (no la probabilidad), se guarda "frase → interpretación" en el navegador y se aplica a frases parecidas. Se pueden exportar (Opciones) como datos de entrenamiento.

## 7. Ayuda (guías, tutoriales y avisos)

Todo lo que explica cómo usar el paquete va en el bloque opcional `ayuda`: el motor solo sabe mostrarlo, nunca trae texto propio. Un paquete sin `ayuda` se ve como siempre, y con la ayuda apagada el programa funciona igual (es una capa visual). El texto admite párrafos (una línea en blanco entre uno y otro), `**negrita**` y `` `código` ``; el HTML se escapa.

```json
"ayuda": {
  "guia": {
    "titulo": "Mapa y lugares",
    "intro": "Qué es y para qué sirve.",
    "secciones": [
      { "titulo": "Armar el mapa", "texto": "Explicación…", "ejemplos": ["Exploro el bosque"], "tutorial": "mapa" }
    ]
  },
  "tutoriales": {
    "mapa": {
      "titulo": "Armar y usar el mapa",
      "descripcion": "Una línea para la lista de tutoriales.",
      "ofrecer": false,
      "pasos": [
        { "titulo": "Los lugares viven acá", "texto": "…", "donde": "seccion:lista:lugares", "abrir": "cerrar", "ejemplo": "Exploro" }
      ]
    }
  },
  "sugerencias": [
    { "id": "mapa_generado", "titulo": "Mapa listo", "cuando": { "evento": "mapa-generado" }, "texto": "Ahora probá…", "ejemplo": "Exploro", "tutorial": "mapa" }
  ]
}
```

- **`guia`** (una por paquete): se abre desde el botón **Guías** de la barra de arriba o desde «? Guía y tutoriales» en el menú de ese paquete (vista *Fuente*). Cada `ejemplos` es un botón que pone esa frase en el cuadro de texto (no la envía). `tutorial` en una sección ofrece un tutorial. `id` (opcional) en una sección deja que un aviso la abra (ver `guia` en los avisos).
- **`tutoriales`** (un espacio de nombres para todos los paquetes; gana el último): una tarjeta por paso, con **Anterior / Siguiente / Salir**, que resalta un lugar de la pantalla y puede abrir una ventana. Se repiten cuando se quiera desde **Guías**. Con `"ofrecer": true` se ofrece solo, una vez, al abrir la app.
  - `donde` (qué se resalta): `entrada`, `atajos`, `diario`, `panel`, `escena`; `seccion:<clave>` (`lista:<id>`, `valores:<id del paquete>`, `contexto`, `conexiones`); `atajo:<texto del botón>` (abre su menú si hace falta); `menu:<id del paquete>`; `accion:<nombre>` (los botones de arriba: `partidas`, `paquetes`, `opciones`, `tablas`, `guias`…); `css:<selector>`. Si no aparece en pantalla (ej. un mapa que todavía no se generó), la tarjeta lo avisa y sigue.
  - `abrir` (qué ventana): `mapa:<lista>`, `generar-mapa:<lista>`, `tablas`, `paquetes`, `opciones`, `mazmorra`, `conexiones`, `guias`, `ayuda`, `partidas` o `cerrar`. Si el paso resalta algo de afuera mientras hay una ventana abierta, esta se cierra sola. Conviene poner `abrir` en cada paso que dependa de una ventana, así «Anterior» también funciona.
  - `ejemplo`: botón «Probar» que pone la frase en el cuadro de texto.
- **`sugerencias`** (avisos de «qué sigue»): un cartel discreto, abajo a la derecha, que aparece una sola vez (`"una_vez": false` para que se repita) cuando pasa lo que dice `cuando`. Se silencian todos con «No mostrar más avisos» o desde **Guías**. No salen durante un tutorial. Uno por evento.
  - `cuando`: `{ "procedimiento": "id" }` o `{ "intencion": "id" }` (se acaba de tirar), o `{ "evento": "…" }` con `inicio` (al abrir la app), `partida-nueva` (al crear una partida desde **Partidas**; no la primera que la app crea sola), `mapa-abierto`, `mapa-generado` o `ubicacion-cambiada` (📍 Moverme acá), o un evento propio: el que un procedimiento pide con el paso `{ "ayuda_evento": "nombre" }` (ej. avisar solo cuando el oráculo da «sí, pero»; el paso no deja línea en el registro).
  - Opcionales: `lista_vacia` (solo si esa lista no tiene elementos), `titulo`, `ejemplo` (botón «Probar: …»), `tutorial` (botón «Ver el tutorial»), `guia` (id de una sección de la guía del mismo paquete: botón «Ver la guía», que abre **Guías** en esa sección y la resalta).
- **«?» sueltos:** `ayuda` en una lista (botón junto a su título en el panel), en un valor, en `mapa` (dentro del mapa; si falta, usa la de la lista) y en `mapa.generador` (dentro de «Generar un mapa»).
- Lo que ya se vio (avisos y tutoriales hechos) se recuerda **en el navegador**, no en la partida ni en el paquete. **Guías → Volver a mostrar** lo borra.
- Los avisos de revisión marcan tutoriales sin pasos, `donde`/`abrir` que no se entienden, listas o atajos inexistentes, y avisos sin `cuando` o que nombran un procedimiento, intención, evento, lista o tutorial que no existe.

## 8. Interpretación (pistas para interpretar una tirada)

El botón **Pistas** que aparece debajo de cada tirada del diario junta, sin IA, lo que ya hay en la partida para ayudar a interpretar el resultado: los **involucrados** (con su ficha, notas, registro y conexiones), **toda la escena** hasta ese punto, los elementos **relacionados**, el **Contexto** y unas **preguntas guía**. Todo eso lo arma el motor con lo que hay; lo único que pone el paquete es el bloque opcional `interpretacion` (preguntas y tiradas extra). Sin ese bloque las pistas funcionan igual, solo que sin preguntas.

```json
"interpretacion": {
  "inspiracion": ["Acción + Tema", "Descripción"],
  "guias": [
    {
      "id": "pide_ayuda",
      "cuando": { "tabla": "bas_tipo_evento", "resultado": "pide_ayuda" },
      "preguntas": [
        "¿Qué pide o qué ofrece {nombre}?",
        "¿Cómo se relaciona «{palabras}» con el pedido?"
      ]
    }
  ]
}
```

- `inspiracion`: textos de **atajos** del paquete (ver 6). Cada uno suma un botón «Tirar más: …» que lanza ese atajo y deja la tirada en el diario (no automática: la pide el jugador). Si la tirada admite un elemento de la lista del involucrado principal (ej. `pnj`), se le pasa ese.
- `guias`: grupos de preguntas. Cada guía tiene `preguntas` (plantillas con `{expresiones}`) y, opcionalmente, `cuando`. Se muestran todas las guías que correspondan, las más específicas (más condiciones) primero, hasta 10 preguntas sin repetir. Una guía con el mismo `id` en otro paquete reemplaza a la anterior.
- `cuando` (todas las condiciones tienen que cumplirse; sin `cuando` la guía vale siempre):
  - `tabla`: id (o lista de ids) de una tabla que se tiró; `resultado`: id (o lista) del resultado que salió en ella (con `tabla`, mira esa tabla; solo, mira cualquiera);
  - `intencion`: id (o lista) de la intención con que se interpretó la tirada (ej. `"acciones"` para una tirada suelta de palabras);
  - `lista`: la lista del involucrado principal (ej. `"pnjs"`); `campos`: `{ "relacion": ["hostil", "odiado"] }`, valores de campos de la ficha del involucrado principal (con los `defecto` aplicados);
  - `sin_involucrados`: `true` para cuando la tirada no nombra a nadie; `con_palabras`: `true` para cuando hay palabras para interpretar.
- `ganchos`: plantillas que **cruzan cada dato relevante con las palabras de la tirada** («Ganchos» en la tarjeta). Solo se arman si la tirada trae palabras (tablas con `palabras: true`). Cada gancho sale de un dato de «lo más relevante» (solo elementos de listas, no notas) y toma una palabra, rotando entre las de la tirada; no hay azar, así que no cambian al repintar. Se muestran tantos como diga la preferencia «ganchos» (4 por defecto). Cada entrada: `{ "id", "cuando", "plantillas": [...] }`; elige la guía más específica que cumpla y, dentro de ella, la plantilla que toca por turno.
  - `cuando.relacion`: cómo se relaciona el dato con la tirada: `principal` (el involucrado principal), `involucrado` (otro involucrado), `conexion` (conectado con un involucrado) o `escena` (nombrado en la escena). Un dato con varias relaciones usa la más fuerte en ese orden (y, entre conexiones, la de mayor intensidad).
  - `cuando.conexion_tipo`: tipo (o lista de tipos) de la conexión, sin distinguir mayúsculas ni tildes (ej. `["enemigo", "rival"]`); `cuando.lista`: lista (o listas) a la que pertenece el dato (ej. `"lugares"`, `"hilos"`).
  - Variables de las plantillas: `nombre` (involucrado principal), `otro` (el dato), `lista` (su lista), `tipo` (tipo de la conexión; vacío si es «otro»), `fuerza` (intensidad 1 a 5), `palabra` (la que toca), `palabras`, `p1` y `p2`.
- Variables de las plantillas: `nombre` (del involucrado principal; «alguien» si no hay), `lista` (su lista), `campos.<id>` (texto del valor del campo, ej. `{minuscula(campos.relacion)}`), `palabras` (las palabras de la tirada unidas con « / »), `p1` y `p2` (las dos primeras palabras sueltas) y `resultado` (texto del primer resultado).
- El **involucrado principal** es el primero que eligió el sorteo (paso `elegir`) o, si no, el primero cuyo nombre aparece en el texto o el resultado de la tirada.
- La revisión del paquete avisa de guías sin preguntas, ganchos sin plantillas o con relaciones o listas inexistentes, tablas, listas o intenciones inexistentes, resultados que la tabla no tiene y atajos de `inspiracion` que no existen. No revisa los ids de campos ni la sintaxis de las plantillas.
- Las pistas **no** muestran «lo que salió» (ya está arriba, en la tirada) ni una sección de cruces por palabras (se probó y las palabras eran demasiado genéricas). El cruce por palabras iguales o parecidas sigue en el motor y se activa dándole peso a «palabra» en Opciones: entonces suma puntos en «lo más relevante». El texto copiado sí incluye lo que salió, para que se entienda por sí solo.
- **Relevancia:** las pistas ordenan los datos con un puntaje (involucrados, conexiones según su intensidad, lo nombrado hace poco en la escena y las coincidencias de palabras) y muestran arriba los de más puntaje. Los pesos no son del paquete: los ajusta el jugador en Opciones.
- **Interpretación del jugador:** el botón **Interpretación** (al lado de Pistas) abre un cuadro para escribir qué significa la tirada. El texto se guarda en la misma entrada del diario, en `significado` (`interpretacion` es el texto de la etiqueta), y viaja con la partida al exportarla.
  - Las Pistas lo leen: en la escena, la tirada figura como «pregunta → resultado → interpretación», y lo que nombra cuenta como nombrado (en la propia tirada, como involucrado). El texto copiado también lo incluye.
  - La ficha de quien nombra la interpretación muestra esa tirada en «En el diario», con la interpretación debajo. Es solo para leer: se cambia en la entrada, y no se copia a la ficha. A la nota de la escena no suma nada (ver `diario_en_escena`).
  - El botón aparece si se tiró en al menos una tabla **sin** `respuesta: true` (ver 2). No aparece en lo que no sale de una tabla: dados sueltos, avisos, algo elegido al azar de una lista. Ej.: una sala con sus medidas y nada que destaque no lo tiene; si además salen dos palabras de cómo es, sí.
- **Interpretar con IA** (opcional y apagado por defecto; `js/consulta.js`): si está `js/interpretacion.js` y el jugador lo prende en Opciones, el cuadro de **Interpretación** suma un botón que pide una propuesta. No se guarda nada hasta que el jugador la elige. Lo que se manda sale de las Pistas:
  - `tipo`: el que declaran las tablas de la tirada (`tipo_interpretacion`). Si declaran más de uno, ninguno.
  - `idioma`: el de la partida, `"es"` o `"en"` (el de sus paquetes, no el de la interfaz).
  - `contexto`: el resultado entero, si dice algo más que las palabras; lo más relevante según las Pistas, en su orden (de los involucrados, la ficha), y los nombres de lo demás que sigue abierto. Hasta 3000 caracteres; se corta por el final.
  - `hechos`: lo que pasó en la escena hasta esa tirada, con las interpretaciones. Hasta 3000 caracteres; si no entra, quedan el comienzo de la escena y lo más reciente.
  - `pregunta` y `palabras`: lo que escribió el jugador (o la etiqueta) y lo que salió en las tablas con `palabras: true`; si no hay ninguna, el resultado.
- El motor guarda en cada entrada del diario el **rastro** de lo que salió (tablas, resultados y elementos elegidos); las entradas anteriores a esta función no lo tienen y se reconstruye leyendo sus líneas de tirada («Nombre de la tabla · d40: 10 → Resultado»).

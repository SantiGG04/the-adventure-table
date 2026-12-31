// Interpretación con un modelo de lenguaje local (LM Studio). Opcional: la app funciona igual sin esto.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
"use strict";

const BASE = `Respondés una pregunta sobre una partida de rol.
Recibís un contexto, a veces lo que ya pasó, una pregunta y una o dos palabras sacadas al azar.

En orden de importancia:
1. Contestá la pregunta de forma directa.
2. Lo que ya pasó es verdad: seguilo y no lo contradigas.
3. Las palabras dan el matiz. Cruzalas entre sí, no las interpretes por separado, y adaptalas a la escena.

Mantené la escala del lugar: en una aldea pasan cosas de aldea. Ahí, "poder" puede ser quién manda en la cocina.
Dá una sola respuesta, de una a tres oraciones cortas, con un detalle concreto.
Puede ser algo normal: no agregues misterio ni peligro si nadie lo pide.
Respetá el tono del contexto. Escribí solo la respuesta.

Ejemplo
Lo que ya pasó: La taberna está llena de gente que ganó en los juegos de azar.
Pregunta: ¿De qué se trataban los juegos?
Palabras: Negociar / Poder
Respuesta: Eran apuestas en varias rondas. En cada una, los jugadores revelaban cuánto poder real tenía su mano.`;



const TIPOS = {
  persona: `La respuesta describe a una persona. Dale un motivo humano y creíble, sin conflicto obligatorio.
Ejemplo
Pregunta: ¿Qué quiere el panadero?
Palabras: Viaje / Orgullo
Respuesta: Quiere que un viajero lleve su pan a la capital. Su maestro le dijo que nunca iba a llegar tan lejos.`,

    gancho: `La respuesta abre una escena para los personajes. Tiene tres partes:
- Qué les pide alguien hoy.
- Por qué le importa a esa persona.
- Un hecho concreto que lo complica. Contalo completo, no lo dejes en misterio.

Ejemplo 1
Pregunta: ¿Qué pasa en el molino?
Palabras: Familia / Secreto
Respuesta: La molinera les pide que escondan a su hermano por una noche. Dejó la guardia sin permiso para cuidar a su madre enferma. El capitán que lo busca es el hermano mayor de los dos.

Ejemplo 2
Pregunta: ¿Qué pasa en el puente?
Palabras: Promesa / Dinero
Respuesta: Un anciano les pide que lo ayuden a pagar el peaje de todos los que crucen hoy. Se lo prometió a su esposa antes de que muriera. Le quedan tres monedas, y la fila recién empieza.`
};

function armarSistema(tipo){
  const extra = TIPOS[tipo] || ""
  return BASE + "\n\n" + extra;
}

function armarMensaje(datos) {
  let texto = "Contexto: " + datos.contexto + "\n\n";

  if (datos.hechos.length > 0) {
    texto = texto + "Lo que ya pasó:\n";
    for (const hecho of datos.hechos) {
      texto = texto + "- " + hecho + "\n";
    }
    texto = texto + "\n";
  }

  texto = texto + "Pregunta: " + datos.pregunta + "\n";
  texto = texto + "Palabras: " + datos.palabras.join(" / ");
  return texto;
}

async function pedirRespuesta(sistema, mensaje, opciones) {
    const pedido = {
        model : opciones.modelo,
        messages : [
            {role : "system", content : sistema},
            {role : "user", content : mensaje}
        ],
        reasoning_effort : "none"
    };

    let respuesta;
    try {
        respuesta = await fetch(opciones.direccion + "/v1/chat/completions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(pedido),
            signal: opciones.senal
        });
    } catch (error) {
        console.error(error);
        throw new Error("No pude conectarme con LM Studio. ¿Está abierto, con el servidor encendido y CORS activado?");
    }

    if (!respuesta.ok) {
        throw new Error("LM Studio rechazó el pedido. Revisá que el modelo esté cargado.");
    }

    const datos = await respuesta.json();
    return datos.choices[0].message.content;
}

function interpretar(datos, opciones) {
    const sistema = armarSistema(datos.tipo);
    const mensaje = armarMensaje(datos);
    return pedirRespuesta(sistema, mensaje, opciones);
}

N.interpretacion = { interpretar };

})(Narrador);
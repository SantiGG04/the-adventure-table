// Interpretación con un modelo de lenguaje local (LM Studio). Opcional: la app funciona igual sin esto.
var Narrador = window.Narrador || {};
window.Narrador = Narrador;

(function (N) {
"use strict";

// Todo lo que cambia con el idioma. Los dos idiomas tienen las mismas claves.
const TEXTOS = {
  es: {
    contexto: "Contexto",
    hechos: "Lo que ya pasó",
    pregunta: "Pregunta",
    palabras: "Palabras",
    sinConexion: "No pude conectarme con LM Studio. ¿Está abierto, con el servidor encendido y CORS activado?",
    rechazado: "LM Studio rechazó el pedido. Revisá que el modelo esté cargado.",

    base: `Respondés una pregunta sobre una partida de rol.
Recibís un contexto, a veces lo que ya pasó, una pregunta y una o más palabras sacadas al azar.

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
Respuesta: Eran apuestas en varias rondas. En cada una, los jugadores revelaban cuánto poder real tenía su mano.`,

    tipos: {
      persona: `La respuesta describe a una persona. Dale un motivo humano y creíble, sin conflicto obligatorio.
Ejemplo
Pregunta: ¿Qué quiere el panadero?
Palabras: Viaje / Orgullo
Respuesta: Quiere que un viajero lleve su pan a la capital. Su maestro le dijo que nunca iba a llegar tan lejos.`,

      lugar: `La respuesta describe un lugar. Contá qué se ve al llegar y un detalle que muestre quién vive o trabaja ahí.
Ejemplo
Pregunta: ¿Cómo es la posada?
Palabras: Escalera / Flores
Respuesta: Hay una maceta en cada escalón, y nadie sube sin esquivarlas. La dueña planta una flor por cada viajero que vuelve.`,

      objeto: `La respuesta describe un objeto, un poder o una trampa. Contá cómo es, para qué sirve y una señal de quién lo usó.
Ejemplo
Pregunta: ¿Qué hay en el cofre?
Palabras: Espejo / Cuerda
Respuesta: Un espejo de mano atado a una cuerda gastada. Un vigía lo colgaba de la torre para avisar con el sol que volvían los barcos.`,

      conversacion: `La respuesta dice de qué habla una persona y con qué actitud. Incluí una frase corta que podría decir. No decidas qué contestan los personajes.
Ejemplo
Pregunta: ¿Qué me dice la pescadora?
Palabras: Advertencia / La familia
Respuesta: Habla bajo, sin dejar de remendar la red. "Si ven a mi hermano, no le presten el bote. Nada peor que yo."`,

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
    }
  },

  en: {
    contexto: "Context",
    hechos: "What already happened",
    pregunta: "Question",
    palabras: "Words",
    sinConexion: "I couldn't connect to LM Studio. Is it open, with the server running and CORS enabled?",
    rechazado: "LM Studio rejected the request. Check that the model is loaded.",

    base: `You answer a question about a tabletop RPG session.
You receive a context, sometimes what already happened, a question and one or more random words.

In order of importance:
1. Answer the question directly.
2. What already happened is true: build on it and never contradict it.
3. The words add the nuance. Combine them instead of reading each one separately, and adapt them to the scene.

Keep the scale of the place: in a village, village things happen. There, "power" can mean who rules the kitchen.
Give a single answer, one to three short sentences, with one concrete detail.
It can be something ordinary: don't add mystery or danger unless asked.
Respect the tone of the context. Write in English, and write only the answer.

Example
What already happened: The tavern is full of people who won at games of chance.
Question: What were the games about?
Words: Negotiate / Power
Answer: They were bets over several rounds. In each one, the players revealed how much real power their hand had.`,

    tipos: {
      persona: `The answer describes a person. Give them a human, believable reason. Conflict is optional.
Example
Question: What does the baker want?
Words: Journey / Pride
Answer: He wants a traveler to take his bread to the capital. His old master told him it would never get that far.`,

      lugar: `The answer describes a place. Say what you see on arrival, and one detail that shows who lives or works there.
Example
Question: What is the inn like?
Words: Stairs / Flowers
Answer: There is a flowerpot on every step, and nobody goes up without dodging them. The owner plants a flower for each traveler who comes back.`,

      objeto: `The answer describes an object, a power or a trap. Say what it looks like, what it is for, and one sign of who used it.
Example
Question: What is in the chest?
Words: Mirror / Rope
Answer: A hand mirror tied to a worn rope. A lookout hung it from the tower to signal with the sun that the boats were coming home.`,

      conversacion: `The answer says what a person talks about and with what attitude. Include one short line they could say. Don't decide what the characters reply.
Example
Question: What does the fisherwoman tell me?
Words: Warning / Family
Answer: She speaks quietly and keeps mending her net. "If you see my brother, don't lend him the boat. He swims worse than I do."`,

      gancho: `The answer opens a scene for the characters. It has three parts:
- What someone asks of them today.
- Why it matters to that person.
- One concrete fact that complicates it. Tell it in full, don't leave it as a mystery.

Example 1
Question: What is going on at the mill?
Words: Family / Secret
Answer: The miller asks them to hide her brother for one night. He left the guard without permission to look after their sick mother. The captain looking for him is their older brother.

Example 2
Question: What is going on at the bridge?
Words: Promise / Money
Answer: An old man asks them to help him pay the toll for everyone who crosses today. He promised it to his wife before she died. He has three coins left, and the line is just getting started.`
    }
  }
};

// Los textos del idioma de la partida. Si no viene o no existe, español.
function textosDe(idioma) {
  return TEXTOS[idioma] || TEXTOS.es;
}

// Las instrucciones para el modelo: la base y, si la tabla tiene un tipo, lo propio de ese tipo.
function armarSistema(tipo, textos) {
  const extra = textos.tipos[tipo] || "";
  return textos.base + "\n\n" + extra;
}

// Lo que se le pregunta: el contexto, lo que ya pasó en la escena, la pregunta y las palabras.
function armarMensaje(datos, textos) {
  let texto = textos.contexto + ": " + datos.contexto + "\n\n";

  if (datos.hechos.length > 0) {
    texto = texto + textos.hechos + ":\n";
    for (const hecho of datos.hechos) {
      texto = texto + "- " + hecho + "\n";
    }
    texto = texto + "\n";
  }

  texto = texto + textos.pregunta + ": " + datos.pregunta + "\n";
  texto = texto + textos.palabras + ": " + datos.palabras.join(" / ");
  return texto;
}

// Envía el pedido a LM Studio y devuelve la respuesta. Los errores ya salen con un mensaje para el jugador.
async function pedirRespuesta(sistema, mensaje, opciones, textos) {
  const pedido = {
    model: opciones.modelo,
    messages: [
      { role: "system", content: sistema },
      { role: "user", content: mensaje }
    ],
    reasoning_effort: "none"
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
    throw new Error(textos.sinConexion);
  }

  if (!respuesta.ok) {
    throw new Error(textos.rechazado);
  }

  const datos = await respuesta.json();
  return datos.choices[0].message.content;
}

function interpretar(datos, opciones) {
  const textos = textosDe(datos.idioma);
  const sistema = armarSistema(datos.tipo, textos);
  const mensaje = armarMensaje(datos, textos);
  return pedirRespuesta(sistema, mensaje, opciones, textos);
}

N.interpretacion = { interpretar };

})(Narrador);

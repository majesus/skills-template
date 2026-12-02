"use strict";

const examples = [
  "Traducir al inglés un contrato concreto (una sola vez)",
  "Comentar el cuadro de mando de ventas cada lunes",
  "Ideas de eslogan para una campaña",
  "Responder reclamaciones según la política de devoluciones",
  "Leer la tabla de producción científica de cada análisis bibliométrico",
  "Decidir a qué comercial se asigna el bonus según sus ventas"
];

const questions = [
  ["¿Se hace varias veces (cada semana, cada cliente, cada informe)?", "Pregunta filtro", "Si la respuesta es No, se recomienda un prompt convencional."],
  ["¿Se quiere siempre el mismo formato o criterio?"],
  ["¿Se puede describir en pasos cómo se hace?"],
  ["¿Se reconoce un buen resultado, y un error, al leerlo?"],
  ["¿Parte siempre del mismo tipo de material o de datos?"],
  ["¿Puede hacerse sin datos confidenciales y sin decidir sobre personas, con revisión humana?", "Requisito"]
];

const verdicts = {
  pending: ["", "Responde las seis preguntas. Si la tarea no se repite, el test puede decidir de inmediato.", "", 50],
  skill: ["Skill", "La tarea se repite y reúne suficientes criterios para guardarla como procedimiento.", "Delimita la tarea y redacta el procedimiento.", 92],
  narrow: ["Acotarla primero", "Cumple algunos criterios. Busca una parte más pequeña que se haga igual cada vez.", "Vuelve a evaluar esa parte antes de crear la skill.", 50],
  prompt: ["Prompt convencional", "La tarea recurrente cumple pocos criterios para guardarla como procedimiento.", "Escribe un prompt para resolver la petición concreta.", 8],
  nonrecurring: ["Prompt convencional", "La tarea se hace una sola vez. Las demás respuestas no cambian el resultado.", "Prueba con otra tarea que sí se repita.", 4],
  gate: ["No automatizarla", "La tarea incumple el requisito sobre confidencialidad, decisiones sobre personas o revisión humana.", "Delimita una parte que cumpla el requisito y vuelve a evaluarla.", 50]
};

function getVerdict(answers) {
  if (answers[0] === 0) return "nonrecurring";
  if (answers.includes(null)) return "pending";
  if (answers[5] === 0) return "gate";
  const score = answers.slice(0, 5).reduce((sum, answer) => sum + answer, 0);
  if (score >= 4) return "skill";
  return score >= 2 ? "narrow" : "prompt";
}

const sections = [
  {
    step: 2, title: "Tarea",
    info: "Escribe una frase con un verbo de acción y un resultado concreto. Si necesitas varias frases para explicar el encargo, acota la tarea.",
    example: "Redacta una nota semanal a partir del cuadro de mando de ventas."
  }, {
    step: 3, title: "Cuándo se usa",
    info: "Describe las peticiones que activan la skill y las peticiones parecidas que quedan fuera. Usa frases que alguien diría de verdad.",
    example: "Úsala cuando se pida resumir los indicadores de ventas de la semana. Excluye las peticiones de previsión."
  }, {
    step: 4, title: "Qué necesita",
    info: "Enumera los datos, archivos o permisos imprescindibles. Indica qué debe preguntar el asistente si falta alguno.",
    example: "Necesita la tabla, el periodo y la fuente. Si falta alguno, pregunta por ese dato antes de redactar."
  }, {
    step: 5, title: "Qué hace",
    info: "Escribe una lista numerada en el orden de ejecución. Cada paso debe describir una acción y dejar algo que se pueda comprobar.",
    example: "1. Comprueba el periodo. 2. Selecciona hasta tres variaciones. 3. Copia sus cifras de la tabla."
  }, {
    step: 5, title: "Qué entrega",
    info: "Define el formato, los apartados, las cantidades y la extensión. Especifica qué verá la persona al recibir el resultado.",
    example: "Una nota de hasta 150 palabras en tres apartados: periodo, tres cifras clave y límites."
  }, {
    step: 6, title: "Qué no debe hacer",
    info: "Fija los límites del procedimiento. Indica qué datos jamás debe inventar y qué acciones quedan fuera de la tarea.",
    example: "No inventes cifras, no atribuyas causas y no envíes la nota a terceros."
  }
];

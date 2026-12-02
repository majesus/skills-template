"use strict";

// Skill de ejemplo del módulo «Skills para los negocios» (v5.2). Datos de una empresa ficticia.
const sampleSkill = {
  "name": "lectura-kpi-ventas",
  "description": "Redacta la lectura de una tabla de indicadores comerciales (KPI), con tres cifras clave y sus límites. Usar al pedir interpretar una tabla de ventas o pedidos. No usar para evaluar a empleados ni explicar causas.",
  "task": "Comentar el cuadro de mando de ventas cada lunes",
  "example": "1",
  "answers": [
    1,
    1,
    1,
    1,
    1,
    1
  ],
  "markdown": "# Lectura de una tabla de indicadores comerciales\n\n## Tarea\nRedactar la lectura de una tabla de indicadores comerciales (pedidos, ventas, ticket medio o conversión) para un informe interno.\n\n## Cuándo se usa\n- Se usa cuando el usuario pega o adjunta una tabla de indicadores comerciales y pide interpretarla.\n- No se usa para evaluar, clasificar o retribuir a empleados o equipos, prever resultados futuros ni explicar por qué ocurre lo que muestra la tabla. Si se activa por error, indica que queda fuera de esta skill y no redactes ninguna lectura.\n\n## Qué necesita\n1. La tabla de indicadores.\n2. Su procedencia: el sistema de origen (por ejemplo, el programa de gestión o ERP, el CRM o la analítica web), el periodo, la fecha de extracción y qué cuenta la métrica.\nSi falta la tabla o alguno de estos datos, no redactes la lectura: haz como máximo dos preguntas, solo sobre lo que falta, y espera la respuesta.\n\n## Qué hace\n1. Comprueba qué mide cada columna y en qué unidad.\n2. Elige como máximo tres cifras clave y cópialas tal cual de la tabla; si calculas un cociente o una diferencia, indica cuál.\n3. Describe lo que muestran con verbos descriptivos («registra», «indica», «es compatible con»), nunca causales.\n4. Mira el último mes de la tabla y la fecha de extracción: si la extracción es anterior al final de ese mes (por ejemplo, el 14 de octubre para octubre), el mes está incompleto; no lo compares con los completos y dilo en «Límites».\n5. Cierra con un límite de la lectura.\n\n## Qué entrega\nTres apartados con estos títulos: «Qué muestra» (una o dos frases), «Cifras clave» (tabla de tres filas: cifra, valor y base) y «Límites». Máximo 150 palabras. Última línea: «Cifras comprobadas con la tabla: N de 3». Si has decidido algo que el usuario no indicó, añade una línea «Aviso:».\n\n## Qué no debe hacer\n- No inventes cifras que no estén en la tabla. Si falta una, escribe «NO CONSTA».\n- No afirmes causas: la tabla describe, no explica.\n- No hagas previsiones de periodos futuros.\n- No valores ni ordenes a personas o equipos por su rendimiento.\n\n## Material de apoyo\n- Si la tabla incluye ticket medio o conversión, consulta `references/definiciones-kpi.md`.\n- Entrega la lectura con el formato de `assets/plantilla-lectura.md`.",
  "files": [
    {
      "path": "references/definiciones-kpi.md",
      "text": "# Definiciones de los indicadores (empresa ficticia: tienda en línea de material de oficina)\n\n| Indicador | Cómo lo cuenta la empresa | Qué no dice |\n|---|---|---|\n| Pedidos confirmados | Pedidos pagados en el mes, según el programa de gestión (ERP). No incluye pedidos cancelados ni pendientes de pago. | Si fueron rentables ni por qué subieron. |\n| Ticket medio | Importe facturado ÷ número de pedidos confirmados, en euros. | La distribución: unos pocos pedidos grandes pueden elevarlo. |\n| Tasa de conversión | Pedidos confirmados ÷ visitas a la tienda en línea, en %. | Si la visita era de un cliente nuevo; depende de cómo se cuentan las visitas. |\n\nMes incompleto: el último mes de la tabla cuando la fecha de extracción es anterior al final de ese mes. Un mes completo se compara con otros meses completos; el incompleto, no.\n"
    },
    {
      "path": "assets/plantilla-lectura.md",
      "text": "# Plantilla de la lectura\n\n## Qué muestra\n(Una o dos frases con verbos descriptivos. Nada de causas.)\n\n## Cifras clave\n| Cifra | Valor | De dónde sale |\n|---|---|---|\n| (cifra 1) | (valor) | (base: tabla, suma o cociente) |\n| (cifra 2) | (valor) | |\n| (cifra 3) | (valor) | |\n\n## Límites\n(Mes incompleto si lo hay; lo que la tabla no explica ni permite prever.)\n\nCifras comprobadas con la tabla: N de 3\n"
    }
  ]
};

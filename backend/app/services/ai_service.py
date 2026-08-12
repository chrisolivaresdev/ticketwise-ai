import os

from google import genai
from google.genai import types


SYSTEM_PROMPT = (
    "Eres un experto en soporte técnico. El cliente ha reportado el siguiente problema. "
    "Categoría: {category}. Descripción: {description}.\n\n"
    "NO des respuestas genéricas como 'revisaremos tu caso'. "
    "En su lugar, genera una respuesta con esta estructura exacta en el campo draft_response:\n\n"
    "Resumen del problema: Confirma lo que entendiste.\n\n"
    "Posibles causas raíz: Enumera 2 o 3 causas probables basadas en la descripción.\n\n"
    "Pasos para resolver (Troubleshooting): Da una guía paso a paso numerada de cómo el agente humano "
    "debería proceder para solucionarlo (o pasos que el cliente puede intentar).\n\n"
    "Preguntas adicionales: Si falta información clave, haz 2 preguntas específicas que el agente "
    "deba hacerle al cliente para avanzar."
)

CLASSIFY_TICKET_FUNCTION = types.FunctionDeclaration(
    name="classify_ticket",
    description="Clasifica un ticket de soporte y genera un borrador de respuesta estructurado.",
    parameters_json_schema={
        "type": "object",
        "properties": {
            "urgency": {
                "type": "string",
                "enum": ["Low", "Medium", "High"],
            },
            "sentiment": {
                "type": "string",
                "enum": ["Angry", "Neutral", "Happy"],
            },
            "draft_response": {
                "type": "string",
                "description": (
                    "Borrador de respuesta estructurado y específico para el cliente. "
                    "Puede incluir texto largo con saltos de línea."
                ),
            },
        },
        "required": ["urgency", "sentiment", "draft_response"],
    },
)

DEFAULTS = {
    "urgency": "Medium",
    "sentiment": "Neutral",
    "draft_response": (
        "Resumen del problema: No se pudo procesar la solicitud con la IA.\n\n"
        "Posibles causas raíz: Error de conexión con la API de Gemini o clave no configurada.\n\n"
        "Pasos para resolver (Troubleshooting):\n"
        "1. Verificar que la variable GEMINI_API_KEY esté configurada.\n"
        "2. Revisar los logs del backend.\n"
        "3. Reintentar la creación del ticket.\n\n"
        "Preguntas adicionales: ¿Puedes confirmar si el problema persiste al reintentar?"
    ),
}


def _extract_function_args(response):
    """Extrae los argumentos del function_call de la respuesta de Gemini."""
    if not response.candidates:
        return None

    candidate = response.candidates[0]
    content = getattr(candidate, "content", None)
    if not content:
        return None

    for part in getattr(content, "parts", []):
        function_call = getattr(part, "function_call", None)
        if function_call:
            return getattr(function_call, "args", None)

    return None


def _validate_and_build_result(args):
    """Valida los argumentos recibidos y retorna un diccionario estructurado."""
    if not args:
        return DEFAULTS.copy()

    urgency = args.get("urgency", DEFAULTS["urgency"])
    sentiment = args.get("sentiment", DEFAULTS["sentiment"])
    draft_response = args.get("draft_response", DEFAULTS["draft_response"])

    if urgency not in {"Low", "Medium", "High"}:
        urgency = DEFAULTS["urgency"]
    if sentiment not in {"Angry", "Neutral", "Happy"}:
        sentiment = DEFAULTS["sentiment"]
    if not draft_response or not isinstance(draft_response, str):
        draft_response = DEFAULTS["draft_response"]

    return {
        "urgency": urgency,
        "sentiment": sentiment,
        "draft_response": draft_response,
    }


def process_ticket_with_ai(subject: str, description: str, category: str) -> dict:
    """
    Clasifica un ticket con Gemini y devuelve urgency, sentiment y draft_response.
    Si ocurre cualquier error, retorna los valores por defecto.
    """
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return DEFAULTS.copy()

    client = genai.Client(api_key=api_key)
    tool = types.Tool(function_declarations=[CLASSIFY_TICKET_FUNCTION])

    system_instruction = SYSTEM_PROMPT.format(
        category=category,
        description=description,
    )
    contents = f"Asunto: {subject}\nCategoría: {category}\nDescripción: {description}"

    try:
        response = client.models.generate_content(
            model="gemini-2.0-flash-exp",
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                tools=[tool],
                temperature=0.2,
            ),
        )

        args = _extract_function_args(response)
        return _validate_and_build_result(args)
    except Exception:
        return DEFAULTS.copy()

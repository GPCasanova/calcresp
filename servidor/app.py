"""Proxy de visión para CalcResp UCIP (Space de Hugging Face).

Recibe una imagen (data URL) y devuelve los parámetros extraídos en JSON.
La clave de Hugging Face vive como secreto del Space, nunca en la PWA.
No se guardan imágenes ni texto reconocido.
"""
import json
import os
import re
import threading
import time
from collections import defaultdict, deque

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from huggingface_hub import InferenceClient
from pydantic import BaseModel, Field

MODELO = os.environ.get("VISION_MODEL", "Qwen/Qwen3-VL-30B-A3B-Instruct")
TOKEN = os.environ.get("HF_TOKEN")
ORIGENES = [
    o.strip()
    for o in os.environ.get(
        "ALLOWED_ORIGINS",
        "https://gpcasanova.github.io,http://localhost:8099,http://127.0.0.1:8099",
    ).split(",")
    if o.strip()
]

CAMPOS_GASOMETRIA = [
    "ph", "pao2", "paco2", "hco3", "be", "sao2", "spo2", "hb", "hct",
    "na", "k", "cl", "ca", "lactato", "fio2",
]
CAMPOS_MONITOR = [
    "fio2", "peep", "pmedia", "pplat", "ppico", "vt", "fr", "flujo", "etco2", "spo2",
]

PROMPT = """Eres un extractor de datos clínicos. Analiza la imagen y extrae SOLO los
parámetros visibles en una gasometría arterial o en la pantalla de un monitor de
ventilación. No inventes valores: si un parámetro no aparece o no se lee con
claridad, devuélvelo como null.

Devuelve EXCLUSIVAMENTE un objeto JSON válido, sin markdown ni explicaciones, con
esta forma exacta:
{"tipo": "gasometria" | "monitor", "campos": {"clave": número | null}}

Claves permitidas:
- gasometria: ph, pao2 (mmHg), paco2 (mmHg), hco3 (mEq/L), be (mEq/L), sao2 (%),
  spo2 (%), hb (g/dL), hct (%), na (mEq/L), k (mEq/L), cl (mEq/L), ca (mmol/L),
  lactato (mmol/L), fio2 (%).
- monitor: fio2 (%), peep (cmH2O), pmedia (cmH2O), pplat (cmH2O), ppico (cmH2O),
  vt (ml), fr (rpm), flujo (L/min), etco2 (mmHg), spo2 (%).

Usa mmHg para PaO2/PaCO2 (si están en kPa, multiplica por 7,50062), porcentaje
para FiO2 (21-100), ml para Vt y g/dL para hemoglobina. Ignora cualquier texto
que no sea un parámetro clínico (nombres, IDs, mensajes de alarma)."""

app = FastAPI(title="CalcResp UCIP · proxy de visión", docs_url=None, redoc_url=None)
app.add_middleware(
    CORSMiddleware,
    allow_origins=ORIGENES,
    allow_methods=["POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)

# Límite sencillo en memoria: 12 peticiones cada 5 minutos por IP.
_LIMITE = 12
_VENTANA = 300
_peticiones = defaultdict(deque)
_candado = threading.Lock()


class Entrada(BaseModel):
    imagen: str = Field(..., min_length=32)
    tipo: str = "auto"


def _permitido(ip: str) -> bool:
    ahora = time.monotonic()
    with _candado:
        cola = _peticiones[ip]
        while cola and ahora - cola[0] > _VENTANA:
            cola.popleft()
        if len(cola) >= _LIMITE:
            return False
        cola.append(ahora)
        return True


def _extraer_json(texto: str) -> dict:
    limpio = re.sub(r"^```(?:json)?\s*|\s*```$", "", (texto or "").strip(), flags=re.I | re.S)
    try:
        return json.loads(limpio)
    except json.JSONDecodeError:
        m = re.search(r"\{.*\}", limpio, flags=re.S)
        if not m:
            raise ValueError("La respuesta del modelo no contiene JSON")
        return json.loads(m.group(0))


def _normalizar(datos: dict, tipo_pedido: str) -> dict:
    campos_in = datos.get("campos") if isinstance(datos.get("campos"), dict) else {}
    tipo = datos.get("tipo")
    if tipo not in ("gasometria", "monitor"):
        tipo = tipo_pedido if tipo_pedido in ("gasometria", "monitor") else "gasometria"
    permitidas = set(CAMPOS_GASOMETRIA) | set(CAMPOS_MONITOR)
    campos = {}
    for clave, valor in campos_in.items():
        if clave not in permitidas or valor is None:
            continue
        if isinstance(valor, bool):
            continue
        if isinstance(valor, str):
            valor = valor.replace(",", ".").strip()
        try:
            numero = float(valor)
        except (TypeError, ValueError):
            continue
        if numero != numero:  # NaN
            continue
        campos[clave] = int(numero) if numero.is_integer() else round(numero, 3)
    return {"tipo": tipo, "campos": campos}


@app.get("/")
def raiz():
    return {"servicio": "CalcResp UCIP · proxy de visión", "endpoints": ["/salud", "/analizar"]}


@app.get("/salud")
def salud():
    return {"ok": True, "modelo": MODELO, "token_configurado": bool(TOKEN)}


@app.post("/analizar")
def analizar(entrada: Entrada, request: Request):
    ip = request.client.host if request.client else "desconocida"
    if not _permitido(ip):
        raise HTTPException(status_code=429, detail="Demasiadas peticiones. Espera unos minutos.")
    if not entrada.imagen.startswith("data:image/"):
        raise HTTPException(status_code=400, detail="La imagen debe ser un data URL de imagen.")
    if len(entrada.imagen) > 8_000_000:
        raise HTTPException(status_code=413, detail="La imagen es demasiado grande.")
    if entrada.tipo not in ("auto", "gasometria", "monitor"):
        raise HTTPException(status_code=400, detail="Tipo no válido.")
    if not TOKEN:
        raise HTTPException(status_code=503, detail="El Space no tiene configurado el secreto HF_TOKEN.")

    pista = ""
    if entrada.tipo == "gasometria":
        pista = "\nEl usuario indica que es una gasometría."
    elif entrada.tipo == "monitor":
        pista = "\nEl usuario indica que es la pantalla de un monitor de ventilación."

    mensajes = [
        {
            "role": "user",
            "content": [
                {"type": "text", "text": PROMPT + pista},
                {"type": "image_url", "image_url": {"url": entrada.imagen}},
            ],
        }
    ]

    try:
        cliente = InferenceClient(model=MODELO, api_key=TOKEN)
        respuesta = cliente.chat_completion(mensajes, max_tokens=700, temperature=0)
        contenido = respuesta.choices[0].message.content
        if isinstance(contenido, list):
            contenido = "".join(
                parte.get("text", "") if isinstance(parte, dict) else str(parte)
                for parte in contenido
            )
        datos = _extraer_json(contenido)
        if not isinstance(datos, dict):
            raise ValueError("La respuesta del modelo no es un objeto JSON")
    except Exception as exc:  # el proveedor puede fallar o rate-limitear
        raise HTTPException(status_code=502, detail=f"El modelo de visión no respondió: {exc}") from exc

    limpio = _normalizar(datos, entrada.tipo)
    if not limpio["campos"]:
        raise HTTPException(status_code=422, detail="No se reconocieron parámetros en la imagen.")
    return limpio

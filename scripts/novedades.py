#!/usr/bin/env python3
"""Curación de novedades bibliográficas de CalcResp UCIP.

Uso:
  python3 scripts/novedades.py              # regenera datos/novedades.json desde la selección revisada
  python3 scripts/novedades.py --candidatas  # busca candidatos recientes en PubMed y genera un borrador para revisar

El script no publica titulares automáticamente: los resúmenes y la relevancia
clínica están en datos/novedades-seleccion.json y se revisan antes de versionar
datos/novedades.json. Solo completa y verifica los metadatos desde PubMed.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
SELECCION = RAIZ / "datos" / "novedades-seleccion.json"
SALIDA = RAIZ / "datos" / "novedades.json"
CANDIDATAS = RAIZ / "datos" / "novedades-candidatas.md"
BASE = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/"


def pedir(url: str, params: dict) -> dict:
    peticion = urllib.request.Request(
        url + "?" + urllib.parse.urlencode(params),
        headers={"User-Agent": "CalcResp-UCIP/1.15 (curacion de novedades)"},
    )
    with urllib.request.urlopen(peticion, timeout=30) as respuesta:
        return json.load(respuesta)


def fecha_iso(dato: dict) -> str:
    raw = (dato.get("sortpubdate") or "").replace("/", "-").split(" ")[0]
    try:
        return dt.date.fromisoformat(raw).isoformat()
    except ValueError:
        return ""


def doi_de(dato: dict) -> str:
    for ident in dato.get("articleids", []):
        if ident.get("idtype") == "doi":
            return str(ident.get("value", "")).strip()
    return ""


def metadatos(pmids: list[str]) -> dict:
    if not pmids:
        return {}
    datos = pedir(BASE + "esummary.fcgi", {"db": "pubmed", "id": ",".join(pmids), "retmode": "json"})
    resultado = datos.get("result", {})
    if "uids" in resultado:
        return {uid: resultado[uid] for uid in resultado["uids"]}
    return {k: v for k, v in resultado.items() if k != "uids"}


def construir_json() -> dict:
    seleccion = json.loads(SELECCION.read_text(encoding="utf-8"))
    elegidos = seleccion.get("items", [])
    if not elegidos:
        raise SystemExit("La selección está vacía.")
    pmids = [str(item["pmid"]).strip() for item in elegidos]
    meta = metadatos(pmids)
    faltan = [pmid for pmid in pmids if pmid not in meta]
    if faltan:
        raise SystemExit(f"PubMed no devolvió metadatos para: {', '.join(faltan)}")

    items = []
    for item in elegidos:
        pmid = str(item["pmid"]).strip()
        dato = meta[pmid]
        doi = str(item.get("doi") or doi_de(dato)).strip()
        if not doi:
            raise SystemExit(f"Falta DOI para PMID {pmid}; revísalo antes de publicar.")
        items.append({
            "pmid": pmid,
            "doi": doi,
            "titulo": str(dato.get("title", "")).strip(),
            "revista": str(dato.get("source", "")).strip(),
            "fecha": fecha_iso(dato),
            "tipo": item.get("tipo", "Artículo"),
            "temas": item.get("temas", []),
            "resumen": item.get("resumen", ""),
            "relevancia": item.get("relevancia", ""),
        })
    items.sort(key=lambda x: (x["fecha"], x["pmid"]), reverse=True)
    return {
        "actualizado": dt.date.today().isoformat(),
        "fuente": "PubMed (selección curada manualmente)",
        "nota": seleccion.get("nota", ""),
        "items": items,
    }


def generar_candidatas(dias: int = 90) -> None:
    hoy = dt.date.today()
    desde = hoy - dt.timedelta(days=dias)
    rango = f'("{desde:%Y/%m/%d}"[Date - Publication] : "{hoy:%Y/%m/%d}"[Date - Publication])'
    consulta = (
        rango
        + " AND (pediatric critical care[Title/Abstract] OR paediatric intensive care[Title/Abstract]"
        + " OR pediatric intensive care[Title/Abstract]) AND (mechanical ventilation[Title/Abstract]"
        + " OR acute respiratory distress syndrome[Title/Abstract] OR respiratory failure[Title/Abstract]"
        + " OR oxygenation[Title/Abstract] OR weaning[Title/Abstract])"
    )
    ids = pedir(BASE + "esearch.fcgi", {
        "db": "pubmed", "term": consulta, "retmax": "40", "retmode": "json", "sort": "date",
    }).get("esearchresult", {}).get("idlist", [])
    meta = metadatos(ids)
    lineas = [
        f"# Candidatas de novedades ({desde.isoformat()} a {hoy.isoformat()})",
        "",
        "Borrador generado para revisión manual. Copia las elegidas a `datos/novedades-seleccion.json`",
        "con resumen y relevancia en español, y después ejecuta `python3 scripts/novedades.py`.",
        "",
    ]
    for pmid in ids:
        dato = meta.get(pmid)
        if not dato:
            continue
        doi = doi_de(dato)
        lineas.append(
            f"- **PMID {pmid}** · {fecha_iso(dato)} · {dato.get('source', '')} · "
            f"{dato.get('title', '').strip()} · {'DA ' + doi if doi else 'sin DOI'}"
        )
    CANDIDATAS.write_text("\n".join(lineas) + "\n", encoding="utf-8")
    print(f"Escrito {CANDIDATAS.relative_to(RAIZ)} con {len(ids)} candidatas.")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--candidatas", action="store_true", help="Genera borrador de candidatas recientes para revisar")
    parser.add_argument("--dias", type=int, default=90, help="Ventana de búsqueda de candidatas (por defecto 90 días)")
    args = parser.parse_args()
    if args.candidatas:
        generar_candidatas(args.dias)
        return 0
    datos = construir_json()
    SALIDA.write_text(json.dumps(datos, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Escrito {SALIDA.relative_to(RAIZ)} con {len(datos['items'])} novedades verificadas.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

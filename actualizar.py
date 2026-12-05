# Lee la planilla de ofertas y genera ofertas.json para la página.
# Uso: python actualizar.py            (lee ofertas.xlsx en esta carpeta)
#      python actualizar.py otra.xlsx  (si el Excel tiene otro nombre)

import json
import sys
import unicodedata
from datetime import date, datetime
from pathlib import Path

from openpyxl import load_workbook

CARPETA = Path(__file__).parent

# Regiones de norte a sur, con palabras que aparecen en "Lugar" o "Institución"
REGIONES = [
    ("Arica y Parinacota", ["arica", "parinacota"]),
    ("Tarapacá", ["tarapaca", "iquique", "alto hospicio"]),
    ("Antofagasta", ["antofagasta", "calama", "chuquicamata"]),
    ("Atacama", ["atacama", "copiapo"]),
    ("Coquimbo", ["coquimbo", "la serena", "ovalle"]),
    ("Valparaíso", ["valparaiso", "vina del mar", "el tabo", "san antonio", "quilpue"]),
    ("Metropolitana", ["santiago", " rm", "rm,", "metropolitana", "providencia", "vitacura", "pudahuel",
                       "puente alto", "cerrillos", "tiltil", "chicureo", "lo barnechea", "nunoa",
                       "la granja", "lampa", "pirque", "las condes", "maipu", "la florida"]),
    ("O'Higgins", ["o'higgins", "ohiggins", "rancagua", "pichilemu"]),
    ("Maule", ["maule", "talca", "curico", "linares"]),
    ("Ñuble", ["nuble", "chillan"]),
    ("Biobío", ["biobio", "concepcion", "los angeles", "talcahuano"]),
    ("La Araucanía", ["araucania", "temuco", "lautaro", "villarrica", "angol"]),
    ("Los Ríos", ["los rios", "valdivia", "huilo"]),
    ("Los Lagos", ["los lagos", "puerto montt", "pargua", "ancud", "chiloe", "llanquihue", "osorno", "calbuco"]),
    ("Aysén", ["aysen", "coyhaique"]),
    ("Magallanes", ["magallanes", "punta arenas", "rio verde", "natales"]),
]


def sin_tildes(texto):
    texto = unicodedata.normalize("NFD", texto.lower())
    return "".join(c for c in texto if unicodedata.category(c) != "Mn")


def adivinar_regiones(*textos):
    # Devuelve todas las regiones que calzan, porque hay avisos para varias a la vez
    junto = " " + sin_tildes(" ".join(t or "" for t in textos)) + " "
    encontradas = [nombre for nombre, claves in REGIONES if any(c in junto for c in claves)]
    return encontradas


def a_texto(valor):
    if valor is None:
        return ""
    if isinstance(valor, (datetime, date)):
        return valor.strftime("%Y-%m-%d")
    return str(valor).strip()


def leer_hoja(libro, nombre):
    # Toma la primera fila como encabezados y devuelve una lista de diccionarios
    if nombre not in libro.sheetnames:
        print(f"Ojo: no encontré la pestaña '{nombre}', la dejo vacía")
        return []
    filas = list(libro[nombre].iter_rows(values_only=True))
    if not filas:
        return []
    encabezados = [a_texto(h) for h in filas[0]]
    datos = []
    for fila in filas[1:]:
        if all(v is None or a_texto(v) == "" for v in fila):
            continue
        datos.append({encabezados[i]: a_texto(v) for i, v in enumerate(fila) if i < len(encabezados)})
    return datos


def main():
    archivo = Path(sys.argv[1]) if len(sys.argv) > 1 else CARPETA / "ofertas.xlsx"
    if not archivo.exists():
        sys.exit(f"No encuentro {archivo}. Deja el Excel en esta carpeta con el nombre ofertas.xlsx")

    libro = load_workbook(archivo, data_only=True)

    ofertas = []
    for fila in leer_hoja(libro, "Ofertas"):
        if not fila.get("Cargo"):
            continue
        ofertas.append({
            "cierre": fila.get("Cierre", ""),
            "area": fila.get("Área", "") or "Otros",
            "cargo": fila.get("Cargo", ""),
            "institucion": fila.get("Institución / empresa", ""),
            "lugar": fila.get("Lugar", ""),
            "renta": fila.get("Renta", ""),
            "jornada": fila.get("Jornada / contrato", ""),
            "requisitos": fila.get("Requisitos clave", ""),
            "postular": fila.get("Cómo postular", ""),
            "publicado": fila.get("Publicado", ""),
            "regiones": adivinar_regiones(fila.get("Lugar"), fila.get("Institución / empresa")),
        })

    recursos = [
        {"tipo": f.get("Tipo", ""), "que": f.get("Qué es", ""), "link": f.get("Link / contacto", "")}
        for f in leer_hoja(libro, "Portales y recursos")
    ]
    links = [
        {"publicado": f.get("Publicado", ""), "link": f.get("Link", ""), "pista": f.get("Pista que venía en el mensaje", "")}
        for f in leer_hoja(libro, "Links sin detalle")
    ]

    salida = {
        "actualizado": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "ofertas": ofertas,
        "recursos": recursos,
        "links": links,
    }
    destino = CARPETA / "ofertas.json"
    destino.write_text(json.dumps(salida, ensure_ascii=False, indent=1), encoding="utf-8")

    sin_region = sum(1 for o in ofertas if not o["regiones"])
    print(f"Listo: {len(ofertas)} ofertas, {len(recursos)} recursos y {len(links)} links en {destino.name}")
    if sin_region:
        print(f"{sin_region} ofertas quedaron sin región (no se pudo saber por el lugar), salen en 'Sin región'")


if __name__ == "__main__":
    main()

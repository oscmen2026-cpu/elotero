# Genera la voz de cada escena con voces de Microsoft (edge-tts), calcula cuánto dura cada escena
# y decide qué composición usar:
#   - Si existe guiones/<video>.json  -> composición fija (Gallinero, TierraMaceta...) con su animación.
#   - Si el video está en src/Root.tsx pero sin guion -> se renderiza tal cual (ej. Elotero).
#   - Si no existe (ej. ElJokerParte1) -> composición dinámica "Narrado" con el guion que llega del pedido.
import asyncio
import json
import os
import re
import unicodedata

import edge_tts
from mutagen.mp3 import MP3

FPS = 30
video = (os.environ.get("VIDEO") or "Gallinero").strip()
voz = os.environ.get("VOZ") or "es-MX-JorgeNeural"
ritmo = (os.environ.get("RITMO") or "+0%").strip()
if not re.fullmatch(r"[+-]\d{1,3}%", ritmo):
    ritmo = "+0%"
crudo = (os.environ.get("GUION") or "").strip()


def leer_pedido(texto):
    """Acepta {id: texto}, {escenas: [{id, texto}]} o [{id, texto}]."""
    if not texto:
        return None, []
    try:
        d = json.loads(texto)
    except Exception:
        print("Aviso: el guion del pedido no es JSON válido; se ignora.")
        return None, []
    if isinstance(d, list):
        return None, [e for e in d if isinstance(e, dict)]
    if isinstance(d, dict) and isinstance(d.get("escenas"), list):
        return d.get("titulo"), [e for e in d["escenas"] if isinstance(e, dict)]
    if isinstance(d, dict):
        return None, [{"id": k, "texto": v} for k, v in d.items() if isinstance(v, str)]
    return None, []


def id_seguro(texto, i, usados):
    base = unicodedata.normalize("NFD", str(texto or "")).encode("ascii", "ignore").decode()
    base = re.sub(r"[^a-zA-Z0-9_]+", "_", base).strip("_").lower()[:30] or f"e{i + 1}"
    final, n = base, 2
    while final in usados:
        final, n = f"{base}_{n}", n + 1
    usados.add(final)
    return final


titulo, pedido = leer_pedido(crudo)
ruta_guion = f"guiones/{video.lower()}.json"
root = open("src/Root.tsx", encoding="utf-8").read()
registrada = re.search(r'id="%s"' % re.escape(video), root) is not None

# Si piden una composición fija (ej. TierraMaceta) pero el guion del pedido trae escenas
# que no son las suyas (otro tema), se usa la automática "Narrado" para no perder el guion nuevo.
if os.path.exists(ruta_guion) and pedido:
    ids_base = {e["id"] for e in json.load(open(ruta_guion, encoding="utf-8"))["escenas"]}
    ids_pedido = {str(e.get("id")) for e in pedido}
    if not (ids_pedido & ids_base) or (ids_pedido - ids_base):
        print(f"El guion del pedido no es de {video}: se usa la composición automática Narrado.")
        ruta_guion = ""
        registrada = False

if ruta_guion and os.path.exists(ruta_guion):
    composicion = video
    base = json.load(open(ruta_guion, encoding="utf-8"))
    escenas = [{"id": e["id"], "texto": e["texto"]} for e in base["escenas"]]
    nuevos = {str(e.get("id")): str(e.get("texto") or "") for e in pedido}
    for e in escenas:
        if e["id"] in nuevos and nuevos[e["id"]].strip():
            e["texto"] = nuevos[e["id"]]
elif registrada and video != "Narrado":
    composicion = video
    escenas = []
else:
    composicion = "Narrado"
    usados = set()
    escenas = [{"id": id_seguro(e.get("id"), i, usados), "texto": str(e.get("texto") or e.get("narration") or "")}
               for i, e in enumerate(pedido)]
    escenas = [e for e in escenas if e["texto"].strip()]
    if not escenas:
        raise SystemExit("El pedido no trae guion: escribe al menos una escena con texto.")

os.makedirs("public/voz", exist_ok=True)


async def main():
    duraciones = {}
    for e in escenas:
        limpio = re.sub(r"\s+", " ", e["texto"].replace("*", "")).strip()
        if not limpio:
            continue
        salida = f"public/voz/{e['id']}.mp3"
        await edge_tts.Communicate(limpio, voz, rate=ritmo).save(salida)
        duraciones[e["id"]] = int(MP3(salida).info.length * FPS) + 16
        print(f"{e['id']}: {duraciones[e['id']] / FPS:.1f} s  {limpio}")
    props = {"guion": {e["id"]: e["texto"] for e in escenas}, "duraciones": duraciones, "voz": bool(duraciones)}
    if composicion == "Narrado":
        props.update(titulo=titulo or "", escenas=escenas)
    json.dump(props, open("props.json", "w", encoding="utf-8"), ensure_ascii=False)
    open("composicion.txt", "w").write(composicion)
    print(f"Composición: {composicion} · {len(escenas)} escenas")


asyncio.run(main())

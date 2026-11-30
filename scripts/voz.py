# Genera la voz de cada escena con voces de Microsoft (edge-tts) y calcula cuánto debe durar cada escena.
import asyncio
import json
import os
import re
import subprocess

import edge_tts

FPS = 30
video = os.environ.get("VIDEO", "Gallinero")
voz = os.environ.get("VOZ") or "es-MX-JorgeNeural"
ritmo = os.environ.get("RITMO") or "+0%"
base = json.load(open(f"guiones/{video.lower()}.json", encoding="utf-8"))
guion = {e["id"]: e["texto"] for e in base["escenas"]}
extra = (os.environ.get("GUION") or "").strip()
if extra:
    for k, v in json.loads(extra).items():
        if k in guion:
            guion[k] = str(v)

os.makedirs("public/voz", exist_ok=True)


def segundos(ruta):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", ruta]).strip())


async def main():
    duraciones = {}
    for id_, texto in guion.items():
        limpio = re.sub(r"\s+", " ", texto.replace("*", "")).strip()
        salida = f"public/voz/{id_}.mp3"
        if limpio:
            await edge_tts.Communicate(limpio, voz, rate=ritmo).save(salida)
            duraciones[id_] = int(segundos(salida) * FPS) + 16
        else:
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono", "-t", "0.3", salida], check=True)
        print(f"{id_}: {duraciones.get(id_, 0) / FPS:.1f} s  {limpio}")
    json.dump({"guion": guion, "duraciones": duraciones, "voz": True}, open("props.json", "w", encoding="utf-8"), ensure_ascii=False)


asyncio.run(main())

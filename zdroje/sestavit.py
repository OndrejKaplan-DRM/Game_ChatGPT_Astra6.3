"""Sestavení offline hry. Vyžaduje pouze standardní knihovnu Pythonu 3.10+."""

from base64 import b64encode
from pathlib import Path

SOURCE = Path(__file__).resolve().parent
GAME = SOURCE.parent / "Voxelizer-Ozveny-nebes.html"
SCRIPTS = ("world", "sky", "render", "audio", "fx", "play", "menu", "main")
ASSETS = {"chakra": "chakra.ttf", "space": "space.ttf", "art": "cover.webp"}


def read(name: str) -> str:
    return (SOURCE / name).read_text(encoding="utf-8")


def build() -> str:
    html = read("index.html")
    for marker, filename in ASSETS.items():
        data = b64encode((SOURCE / filename).read_bytes()).decode("ascii")
        html = html.replace(f"@{marker}@", data)

    code = "\n".join(read(f"{name}.js") for name in SCRIPTS)
    licenses = "\n".join(read(name) for name in ("chakrapetch.txt", "spacegrotesk.txt"))
    return html.replace("@code@", code).replace("@license@", licenses.replace("--", "–"))


if __name__ == "__main__":
    GAME.write_text(build(), encoding="utf-8", newline="\n")
    print(f"Hotovo: {GAME.name}")

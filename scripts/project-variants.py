"""Gera versões menores (480 e 960 px de largura) dos prints dos projetos.

O card e a capa usam srcset: no celular o navegador baixa a de 960 px em vez da
de 1600, e as miniaturas da galeria usam a de 480. Parte dos WebP de 1600 px que
já estão em public/ (nem todo projeto tem o PNG original em scripts/source),
então rode depois do project-images.py sempre que um print mudar.

Uso, na raiz do projeto:
    python scripts/project-variants.py
"""
import re
from pathlib import Path

from PIL import Image

OUT_DIR = Path('public/assets/images/projects')

WIDTHS = (480, 960)
QUALITY = 78

VARIANT = re.compile(r'-\d+$')

for path in sorted(OUT_DIR.glob('*/*.webp')):
    if VARIANT.search(path.stem):
        continue
    image = Image.open(path).convert('RGB')
    for width in WIDTHS:
        height = round(image.height * width / image.width)
        out = path.with_name(f'{path.stem}-{width}.webp')
        image.resize((width, height), Image.LANCZOS).save(out, 'WEBP', quality=QUALITY)
        print(f'{out}  {out.stat().st_size // 1024} KB')

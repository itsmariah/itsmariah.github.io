"""Gera a imagem de prévia (1200x630, JPG) de cada estudo de caso a partir da capa do projeto.

É a imagem que aparece ao compartilhar /projetos/<id>/ no LinkedIn, WhatsApp etc. (ver
src/seo/casePages.ts). JPG porque nem todo site que gera prévia aceita WebP. Recorta pelo topo,
onde fica o começo da landing. Um teste avisa se algum estudo de caso ficar sem imagem.

Uso, na raiz do projeto:
    python scripts/case-og-images.py
"""
from pathlib import Path

from PIL import Image

IMAGES_DIR = Path('public/assets/images/projects')
OUT_DIR = Path('public/og')

SIZE = (1200, 630)
QUALITY = 85

# Projeto com estudo de caso -> capa (a primeira imagem em src/data/projects.ts)
COVERS = {
    'skillupdev': 'skillupdev_lading1.webp',
    'geldtrack': 'geldtrack_landing.webp',
    'mistydoces': 'mistydoces_landing.webp',
    'papele': 'papele_landing.webp',
}

OUT_DIR.mkdir(parents=True, exist_ok=True)

for project, file in COVERS.items():
    image = Image.open(IMAGES_DIR / project / file).convert('RGB')
    height = round(image.width * SIZE[1] / SIZE[0])
    image = image.crop((0, 0, image.width, height)).resize(SIZE, Image.LANCZOS)
    out = OUT_DIR / f'{project}.jpg'
    image.save(out, 'JPEG', quality=QUALITY, optimize=True, progressive=True)
    print(f'{out}  {out.stat().st_size // 1024} KB')

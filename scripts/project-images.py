"""Gera os prints dos projetos (WebP 1600x900) a partir dos PNGs originais.

Também tira o selo de desenvolvimento do Next.js (o "N" no canto inferior
esquerdo), copiando por cima dele o trecho de fundo logo ao lado.

Uso, na raiz do projeto (depois, gere as versões menores com o project-variants.py):
    python scripts/project-images.py
"""
from pathlib import Path

from PIL import Image

SOURCE_DIR = Path('scripts/source/projects')
OUT_DIR = Path('public/assets/images/projects')

SIZE = (1600, 900)
QUALITY = 80

# Área do selo nas capturas 1920x1080: (esquerda, topo, direita, base)
BADGE = (0, 1000, 90, 1080)

# Prints em que o selo fica em cima de conteúdo: em vez de cobrir, recorta
# mantendo 16:9 (na dashboard da MistyDoces ele cobre o avatar e o "Ver loja")
CROP = {
    ('mistydoces', 'dashboard'): (0, 0, 1728, 972),
}

SELECTED = {
    'mistydoces': ['landing', 'ladingdarkmode', 'about', 'carrinho', 'dashboard'],
    'papele': ['landing', 'landing2', 'produtos2', 'produto_individual', 'dashboard', 'escala'],
}

for project, names in SELECTED.items():
    (OUT_DIR / project).mkdir(parents=True, exist_ok=True)
    for name in names:
        image = Image.open(SOURCE_DIR / project / f'{name}.png').convert('RGB')
        if (project, name) in CROP:
            image = image.crop(CROP[project, name])
        else:
            left, top, right, bottom = BADGE
            width = right - left
            patch = image.crop((right, top, right + width, bottom))
            image.paste(patch, (left, top))
        out = OUT_DIR / project / f'{project}_{name}.webp'
        image.resize(SIZE, Image.LANCZOS).save(out, 'WEBP', quality=QUALITY)
        print(f'{out}  {out.stat().st_size // 1024} KB')

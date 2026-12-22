"""Monta fitness/www para o Capacitor e converte as imagens dos corpos para WebP (precisa de Pillow)."""
import pathlib, shutil
from PIL import Image

AQUI = pathlib.Path(__file__).parent
WWW = AQUI / 'www'
shutil.rmtree(WWW, ignore_errors=True)
WWW.mkdir()
for nome in ['index.html', 'style.css', 'marca.js', 'data.js', 'desenhos.js', 'engine.js', 'app.js']:
    shutil.copy(AQUI / nome, WWW / nome)
corpos = sorted((AQUI / 'img' / 'corpos').glob('*.png'))
(WWW / 'img' / 'corpos').mkdir(parents=True)
for png in corpos:
    Image.open(png).save(WWW / 'img' / 'corpos' / (png.stem + '.webp'), 'WEBP', quality=82)
(WWW / 'logo').mkdir()
shutil.copy(AQUI / 'logo' / 'icone-loja.svg', WWW / 'logo' / 'icone-loja.svg')
print(f'www pronto; {len(corpos)} de 64 imagens')

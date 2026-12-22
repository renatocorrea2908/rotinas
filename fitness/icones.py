"""Gera ícones e telas de abertura Android e iOS a partir de logo/icone-loja-1024.png (precisa de Pillow). Rodar uma vez."""
import pathlib, glob
from PIL import Image, ImageDraw

AQUI = pathlib.Path(__file__).parent
RES = AQUI / 'android/app/src/main/res'
FUNDO = (7, 11, 22)
icone = Image.open(AQUI / 'logo/icone-loja-1024.png').convert('RGB')

def centrado(w, h, lado):
    tela = Image.new('RGB', (w, h), FUNDO)
    tela.paste(icone.resize((lado, lado), Image.LANCZOS), ((w - lado) // 2, (h - lado) // 2))
    return tela

for dens, k in [('mdpi', 1), ('hdpi', 1.5), ('xhdpi', 2), ('xxhdpi', 3), ('xxxhdpi', 4)]:
    pasta = RES / f'mipmap-{dens}'
    n, g = int(48 * k), int(108 * k)
    icone.resize((n, n), Image.LANCZOS).save(pasta / 'ic_launcher.png')
    mascara = Image.new('L', (n * 4, n * 4), 0)
    ImageDraw.Draw(mascara).ellipse((0, 0, n * 4, n * 4), fill=255)
    redondo = icone.resize((n, n), Image.LANCZOS).convert('RGBA')
    redondo.putalpha(mascara.resize((n, n), Image.LANCZOS))
    redondo.save(pasta / 'ic_launcher_round.png')
    centrado(g, g, int(g * .8)).save(pasta / 'ic_launcher_foreground.png')

for f in glob.glob(str(RES / 'drawable*/splash.png')) + glob.glob(str(AQUI / 'ios/App/App/Assets.xcassets/Splash.imageset/*.png')):
    w, h = Image.open(f).size
    centrado(w, h, min(w, h) // 4).save(f)

icone.save(AQUI / 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png')

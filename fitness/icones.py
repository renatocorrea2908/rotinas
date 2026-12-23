"""Gera ícones e telas de abertura Android e iOS a partir de logo/icone-loja-1024.png (precisa de Pillow). Rodar uma vez."""
import pathlib, glob
from PIL import Image, ImageDraw, ImageFont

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

# Tela de abertura (regra da Judge): logo, nome inteiro e "por FineApps" menor.
FONTE = '/usr/share/fonts/opentype/inter/Inter-%s.otf'

def assinatura(d, cx, y, u):
    d.text((cx, y), 'Be Your Hero Fitness', font=ImageFont.truetype(FONTE % 'Bold', int(u)), fill=(238, 240, 255), anchor='ma')
    d.text((cx, y + u * 1.35), 'por FineApps', font=ImageFont.truetype(FONTE % 'Regular', int(u * .62)), fill=(170, 176, 205), anchor='ma')

def abertura(w, h):
    # logo vertical do Mark (logo/byh-fitness-vertical.svg, sem o retângulo de fundo)
    logo = Image.open(AQUI / 'logo/abertura.png')
    larg = min(w, h) * 45 // 100
    logo = logo.resize((larg, round(logo.height * larg / logo.width)), Image.LANCZOS)
    tela = Image.new('RGB', (w, h), FUNDO)
    tela.paste(logo, ((w - logo.width) // 2, (h - logo.height) // 2), logo)
    return tela

# Android 12+ mostra só o ícone na abertura do sistema; o nome vai na imagem de marca (200 x 80 dp).
marca = Image.new('RGB', (800, 320), FUNDO)
assinatura(ImageDraw.Draw(marca), 400, 80, 68)
(RES / 'drawable-xxxhdpi').mkdir(exist_ok=True)
marca.save(RES / 'drawable-xxxhdpi/marca_abertura.png')

for f in glob.glob(str(RES / 'drawable*/splash.png')) + glob.glob(str(AQUI / 'ios/App/App/Assets.xcassets/Splash.imageset/*.png')):
    w, h = Image.open(f).size
    abertura(w, h).save(f)

icone.save(AQUI / 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png')

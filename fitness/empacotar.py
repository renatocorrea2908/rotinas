"""Monta fitness/www para o Capacitor."""
import pathlib, shutil

AQUI = pathlib.Path(__file__).parent
WWW = AQUI / 'www'
shutil.rmtree(WWW, ignore_errors=True)
WWW.mkdir()
for nome in ['index.html', 'style.css', 'marca.js', 'data.js', 'engine.js', 'forma.js', 'jogo.js', 'app.js', 'img/neutra.svg', 'logo/icone-loja.svg']:
    (WWW / nome).parent.mkdir(exist_ok=True)
    shutil.copy(AQUI / nome, WWW / nome)
for pasta in ['img/ex', 'img/corpo']:  # fotos (ver FOTOS em app.js)
    if (AQUI / pasta).is_dir():
        shutil.copytree(AQUI / pasta, WWW / pasta)
print('www pronto')

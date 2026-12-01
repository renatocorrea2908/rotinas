"""Prepara e (sob ordem) envia uma versão iOS do Be Your Hero para a revisão da Apple, sem clique do Renato.

Modos (MODO):
  preparar -> cria ou ajusta a versão (VERSAO_IOS), anexa o build (BUILD_IOS), põe o "O que há de novo"
              (loja/whatsnew-ios.txt) e deixa a liberação MANUAL. Não envia nada para revisão.
  enviar   -> faz tudo do "preparar" e depois submete à revisão.
Nunca libera para a loja: a liberação continua pela ação liberar_ios do lojas.yml.
Travas: só mexe em versão no estado PREPARE_FOR_SUBMISSION (ou cria uma nova); o build tem de ser
da mesma versão e estar VALID; o texto tem de existir e ter até 4000 caracteres.
Segredos: ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8.
"""
import os, sys, time
import jwt, requests

APP_ID = '6836347782'
ASC = 'https://api.appstoreconnect.apple.com/v1'
MODO = os.environ.get('MODO', 'preparar')
VERSAO = os.environ.get('VERSAO_IOS', '').strip()
BUILD = os.environ.get('BUILD_IOS', '').strip()
EDITAVEIS = {'PREPARE_FOR_SUBMISSION'}


def H():
    tok = jwt.encode({'iss': os.environ['ASC_ISSUER_ID'], 'iat': int(time.time()),
                      'exp': int(time.time()) + 900, 'aud': 'appstoreconnect-v1'},
                     os.environ['ASC_KEY_P8'], algorithm='ES256',
                     headers={'kid': os.environ['ASC_KEY_ID'], 'typ': 'JWT'})
    return {'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/json'}


def api(method, path, **kw):
    r = requests.request(method, f'{ASC}{path}', headers=H(), timeout=120, **kw)
    print(f'{method} {path.split("?")[0]}: {r.status_code}')
    if r.status_code >= 300:
        print(r.text[:2000]); sys.exit(1)
    return r.json() if r.text.strip() else {}


if MODO not in ('preparar', 'enviar') or not VERSAO or not BUILD:
    sys.exit('Informe MODO (preparar|enviar), VERSAO_IOS (ex.: 1.0.2) e BUILD_IOS (ex.: 103).')
texto = open('loja/whatsnew-ios.txt', encoding='utf-8').read().strip()
if not texto or len(texto) > 4000:
    sys.exit('loja/whatsnew-ios.txt vazio ou com mais de 4000 caracteres.')

# 1) Versão: reusa a que está em preparação; senão cria.
vs = api('GET', f'/apps/{APP_ID}/appStoreVersions',
         params={'filter[platform]': 'IOS', 'limit': 20})['data']
for v in vs:
    print(f"- {v['attributes']['versionString']}: {v['attributes']['appStoreState']}")
if any(v['attributes']['versionString'] == VERSAO and v['attributes']['appStoreState'] not in EDITAVEIS for v in vs):
    sys.exit(f'A versão {VERSAO} já existe e não está em preparação. Nada feito.')
v = next((x for x in vs if x['attributes']['appStoreState'] in EDITAVEIS), None)
if v:
    if v['attributes']['versionString'] != VERSAO or v['attributes'].get('releaseType') != 'MANUAL':
        api('PATCH', f"/appStoreVersions/{v['id']}", json={'data': {'type': 'appStoreVersions', 'id': v['id'],
            'attributes': {'versionString': VERSAO, 'releaseType': 'MANUAL'}}})
else:
    v = api('POST', '/appStoreVersions', json={'data': {'type': 'appStoreVersions',
        'attributes': {'platform': 'IOS', 'versionString': VERSAO, 'releaseType': 'MANUAL'},
        'relationships': {'app': {'data': {'type': 'apps', 'id': APP_ID}}}}})['data']
vid = v['id']
print('Versão em preparação:', VERSAO, vid)

# 2) Build: o número pedido, da mesma versão, processado (espera até 30 min).
b = None
for _ in range(60):
    bs = api('GET', '/builds', params={'filter[app]': APP_ID, 'filter[version]': BUILD,
                                        'filter[preReleaseVersion.version]': VERSAO, 'limit': 5})['data']
    if bs and bs[0]['attributes'].get('processingState') == 'VALID':
        b = bs[0]; break
    print('  build ainda não pronto:', bs[0]['attributes'].get('processingState') if bs else 'não encontrado')
    time.sleep(30)
if not b:
    sys.exit(f'Build {BUILD} da versão {VERSAO} não ficou pronto. Nada enviado.')
if b['attributes'].get('usesNonExemptEncryption') is None:
    api('PATCH', f"/builds/{b['id']}", json={'data': {'type': 'builds', 'id': b['id'],
        'attributes': {'usesNonExemptEncryption': False}}})
api('PATCH', f'/appStoreVersions/{vid}/relationships/build', json={'data': {'type': 'builds', 'id': b['id']}})
print('Build anexado:', BUILD)

# 3) "O que há de novo" em pt-BR.
locs = api('GET', f'/appStoreVersions/{vid}/appStoreVersionLocalizations')['data']
loc = next((l for l in locs if l['attributes']['locale'] == 'pt-BR'), None)
if not loc:
    sys.exit('Sem localização pt-BR na versão. Nada enviado.')
api('PATCH', f"/appStoreVersionLocalizations/{loc['id']}", json={'data': {'type': 'appStoreVersionLocalizations',
    'id': loc['id'], 'attributes': {'whatsNew': texto}}})
print('O que há de novo:', texto)

if MODO == 'preparar':
    print('PREPARADO: nada foi enviado para revisão.'); sys.exit(0)

# 4) Submeter: reusa envio aberto; senão cria.
subs = api('GET', '/reviewSubmissions', params={'filter[app]': APP_ID, 'filter[platform]': 'IOS',
                                                'filter[state]': 'READY_FOR_REVIEW'})['data']
sub = subs[0] if subs else api('POST', '/reviewSubmissions', json={'data': {'type': 'reviewSubmissions',
    'attributes': {'platform': 'IOS'}, 'relationships': {'app': {'data': {'type': 'apps', 'id': APP_ID}}}}})['data']
itens = api('GET', f"/reviewSubmissions/{sub['id']}/items")['data']
if not itens:
    api('POST', '/reviewSubmissionItems', json={'data': {'type': 'reviewSubmissionItems', 'relationships': {
        'reviewSubmission': {'data': {'type': 'reviewSubmissions', 'id': sub['id']}},
        'appStoreVersion': {'data': {'type': 'appStoreVersions', 'id': vid}}}}})
api('PATCH', f"/reviewSubmissions/{sub['id']}", json={'data': {'type': 'reviewSubmissions', 'id': sub['id'],
    'attributes': {'submitted': True}}})
estado = api('GET', f'/appStoreVersions/{vid}')['data']['attributes']['appStoreState']
print(f'ENVIADO: iOS {VERSAO} (build {BUILD}) para revisão. Estado agora: {estado}')

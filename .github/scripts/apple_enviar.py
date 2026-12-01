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
         params={'filter[platform]': 'IOS', 'limit': 200})['data']
for v in vs:
    print(f"- {v['attributes']['versionString']}: {v['attributes']['appStoreState']}")
if any(v['attributes']['versionString'] == VERSAO and v['attributes']['appStoreState'] not in EDITAVEIS for v in vs):
    sys.exit(f'A versão {VERSAO} já existe e não está em preparação. Nada feito.')
v = next((x for x in vs if x['attributes']['appStoreState'] in EDITAVEIS), None)
def chave(x):
    return tuple(int(p) for p in x.split('.') if p.isdigit())
if v and v['attributes']['versionString'] != VERSAO:
    antiga = v['attributes']['versionString']
    if chave(antiga) > chave(VERSAO):
        sys.exit(f'Já existe a versão {antiga} em preparação, maior que {VERSAO}. Nada feito.')
    print(f'Renomeando a versão em preparação: {antiga} -> {VERSAO}')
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
    st = bs[0]['attributes'].get('processingState') if bs else None
    if bs and bs[0]['attributes'].get('expired'):
        sys.exit(f'Build {BUILD} expirado. Nada enviado.')
    if st in ('FAILED', 'INVALID'):
        sys.exit(f'Build {BUILD} com estado {st}. Nada enviado.')
    if st == 'VALID':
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
if not any(l['attributes']['locale'] == 'pt-BR' for l in locs):
    sys.exit('Sem localização pt-BR na versão. Nada enviado.')
for loc in locs:  # a Apple exige o texto em todas as línguas da ficha
    api('PATCH', f"/appStoreVersionLocalizations/{loc['id']}", json={'data': {'type': 'appStoreVersionLocalizations',
        'id': loc['id'], 'attributes': {'whatsNew': texto}}})
    print('  língua:', loc['attributes']['locale'])
print('O que há de novo:', texto)

if MODO == 'preparar':
    print('PREPARADO: nada foi enviado para revisão.'); sys.exit(0)

# 4) Submeter: reusa envio aberto; senão cria.
subs = api('GET', '/reviewSubmissions', params={'filter[app]': APP_ID, 'filter[platform]': 'IOS',
                                                'filter[state]': 'READY_FOR_REVIEW'})['data']
sub = subs[0] if subs else api('POST', '/reviewSubmissions', json={'data': {'type': 'reviewSubmissions',
    'attributes': {'platform': 'IOS'}, 'relationships': {'app': {'data': {'type': 'apps', 'id': APP_ID}}}}})['data']
itens = api('GET', f"/reviewSubmissions/{sub['id']}/items", params={'include': 'appStoreVersion'})['data']
versoes_no_envio = {(i.get('relationships', {}).get('appStoreVersion', {}).get('data') or {}).get('id') for i in itens} - {None}
if versoes_no_envio - {vid}:
    sys.exit(f'O envio aberto já tem outra versão ({versoes_no_envio - {vid}}). Nada enviado; conferir à mão.')
if vid not in versoes_no_envio:
    api('POST', '/reviewSubmissionItems', json={'data': {'type': 'reviewSubmissionItems', 'relationships': {
        'reviewSubmission': {'data': {'type': 'reviewSubmissions', 'id': sub['id']}},
        'appStoreVersion': {'data': {'type': 'appStoreVersions', 'id': vid}}}}})
r = api('PATCH', f"/reviewSubmissions/{sub['id']}", json={'data': {'type': 'reviewSubmissions', 'id': sub['id'],
    'attributes': {'submitted': True}}})
est_envio = r.get('data', {}).get('attributes', {}).get('state')
for _ in range(10):  # a Apple pode demorar alguns segundos para atualizar o estado da versão
    estado = api('GET', f'/appStoreVersions/{vid}')['data']['attributes']['appStoreState']
    if estado in ('WAITING_FOR_REVIEW', 'IN_REVIEW'):
        break
    time.sleep(15)
print(f'Estado do envio: {est_envio}; estado da versão: {estado}')
if est_envio not in ('WAITING_FOR_REVIEW', 'IN_REVIEW') or estado not in ('WAITING_FOR_REVIEW', 'IN_REVIEW'):
    sys.exit('O envio não confirmou a entrada na fila de revisão. Conferir.')
print(f'ENVIADO: iOS {VERSAO} (build {BUILD}) para revisão.')

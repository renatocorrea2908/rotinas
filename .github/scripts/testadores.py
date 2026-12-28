"""Só leitura: conta grupos e testadores do TestFlight e do teste interno da Play.
O repositório é público: imprime apenas números, nunca nome, e-mail ou corpo de resposta."""
import json, os, sys, time
import jwt, requests
from google.oauth2 import service_account
from google.auth.transport.requests import Request

APP_ID, PKG = '6836347782', 'fineapps.beyourhero'
ASC = 'https://api.appstoreconnect.apple.com/v1'


def numero(r, onde):
    if r.status_code >= 300:
        print(f'{onde}: HTTP {r.status_code}')
        sys.exit(1)
    return r.json()


tok = jwt.encode({'iss': os.environ['ASC_ISSUER_ID'], 'iat': int(time.time()), 'exp': int(time.time()) + 900,
                  'aud': 'appstoreconnect-v1'}, os.environ['ASC_KEY_P8'], algorithm='ES256',
                 headers={'kid': os.environ['ASC_KEY_ID'], 'typ': 'JWT'})
H = {'Authorization': 'Bearer ' + tok}
grupos = numero(requests.get(f'{ASC}/apps/{APP_ID}/betaGroups', headers=H, timeout=60), 'Apple grupos')['data']
print('TestFlight grupos:', len(grupos))
for i, g in enumerate(grupos, 1):
    a = g['attributes']
    t = numero(requests.get(f"{ASC}/betaGroups/{g['id']}/betaTesters?limit=1", headers=H, timeout=60), 'Apple testadores')
    print(f"- grupo {i}: interno={a.get('isInternalGroup')} todos_os_builds={a.get('hasAccessToAllBuilds')} "
          f"link_publico={a.get('publicLinkEnabled')} testadores={t['meta']['paging']['total']}")

c = service_account.Credentials.from_service_account_info(
    json.loads(os.environ['PLAY_JSON']), scopes=['https://www.googleapis.com/auth/androidpublisher'])
c.refresh(Request())
P = {'Authorization': 'Bearer ' + c.token}
base = f'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/{PKG}'
eid = numero(requests.post(f'{base}/edits', headers=P, json={}, timeout=60), 'Play edição')['id']
try:
    d = numero(requests.get(f'{base}/edits/{eid}/testers/internal', headers=P, timeout=60), 'Play testadores')
    print('Play teste interno: grupos do Google =', len(d.get('googleGroups', [])),
          '(listas de e-mail do Console não aparecem na API)')
finally:
    requests.delete(f'{base}/edits/{eid}', headers=P, timeout=60)

"""Preço do beyourhero_legend e texto promocional na App Store (card 607).

ACAO:
  preco_consultar  -> só leitura: mostra o calendário de preços e o que mudaria.
  preco_mudar      -> move a volta ao preço cheio para DATA (2027-01-03; desfazer: 2027-01-02).
  texto_voltar     -> texto promocional sem o lançamento (só a partir de 03/01/2027, Brasília).
  texto_lancamento -> desfaz: volta o texto do lançamento.
"""
import json, os, sys, time, datetime
import jwt, requests

APP_ID = '6836347782'
PRODUTO = 'beyourhero_legend'
ASC = 'https://api.appstoreconnect.apple.com'
DATAS = ('2027-01-02', '2027-01-03')
TEXTOS = {
    'texto_voltar': 'Cada hábito cumprido vira XP. Escolha sua classe, derrote o chefão da semana e evolua seu herói rumo à Lenda.',
    'texto_lancamento': 'Lançamento: Be Your Hero Legend por R$ 29,90 até 02/01 (depois, R$ 49,90). Cada hábito cumprido vira XP, que leva seu herói até a Lenda.',
}
ACAO = os.environ['ACAO']


def api(method, path, **kw):
    tok = jwt.encode({'iss': os.environ['ASC_ISSUER_ID'], 'iat': int(time.time()),
                      'exp': int(time.time()) + 900, 'aud': 'appstoreconnect-v1'},
                     os.environ['ASC_KEY_P8'], algorithm='ES256',
                     headers={'kid': os.environ['ASC_KEY_ID'], 'typ': 'JWT'})
    r = requests.request(method, ASC + path, headers={'Authorization': 'Bearer ' + tok}, timeout=60, **kw)
    print(method, path.split('?')[0], r.status_code)
    if r.status_code >= 300:
        sys.exit(r.text[:2000])
    return r.json() if r.content else {}


def calendario(sid):
    r = api('GET', f'/v1/inAppPurchasePriceSchedules/{sid}/manualPrices'
                   '?include=inAppPurchasePricePoint,territory&limit=200')
    if r.get('links', {}).get('next'):
        sys.exit('Calendário com mais de 200 linhas: gravar apagaria preços. Nada foi mudado.')
    pontos = {i['id']: i['attributes'].get('customerPrice') for i in r.get('included', [])
              if i['type'] == 'inAppPurchasePricePoints'}
    linhas = []
    for p in r['data']:
        pp = p['relationships']['inAppPurchasePricePoint']['data']['id']
        linhas.append({'pais': p['relationships']['territory']['data']['id'], 'ponto': pp,
                       'preco': pontos.get(pp), 'inicio': p['attributes'].get('startDate'),
                       'fim': p['attributes'].get('endDate')})
    linhas.sort(key=lambda x: (x['pais'], x['inicio'] or ''))
    for x in linhas:
        print(f"- {x['pais']}: {x['preco']} de {x['inicio']} até {x['fim']}")
    return linhas


def preco():
    iap = api('GET', f'/v1/apps/{APP_ID}/inAppPurchasesV2?filter[productId]={PRODUTO}')['data'][0]['id']
    sid = api('GET', f'/v2/inAppPurchases/{iap}/iapPriceSchedule')['data']['id']
    base = api('GET', f'/v1/inAppPurchasePriceSchedules/{sid}/baseTerritory')['data']['id']
    print('País base:', base)
    atual = calendario(sid)
    auto = api('GET', f'/v1/inAppPurchasePriceSchedules/{sid}/automaticPrices?include=territory&limit=200')
    print('Países com preço automático (seguem o país base):', auto.get('meta', {}).get('paging', {}).get('total'))

    nova = os.environ.get('DATA', '').strip() or DATAS[1]
    if nova not in DATAS:
        sys.exit(f'DATA tem de ser uma de {DATAS}.')
    velha = DATAS[0] if nova == DATAS[1] else DATAS[1]
    ini = [x for x in atual if x['inicio'] == velha]
    fim = [x for x in atual if x['fim'] == velha]
    if not ini or not fim:
        print(f'Nada a mudar: não há virada de preço em {velha} (início={len(ini)}, fim={len(fim)}).')
        return
    troca = lambda d: nova if d == velha else d
    novo = [dict(x, inicio=troca(x['inicio']), fim=troca(x['fim'])) for x in atual]
    print(f'Plano: virada de {velha} para {nova}; preços e demais datas iguais.')
    for x in novo:
        print(f"+ {x['pais']}: {x['preco']} de {x['inicio']} até {x['fim']}")
    if ACAO != 'preco_mudar':
        return
    ids = ['${p%d}' % i for i in range(len(novo))]
    api('POST', '/v1/inAppPurchasePriceSchedules', json={
        'data': {'type': 'inAppPurchasePriceSchedules', 'relationships': {
            'inAppPurchase': {'data': {'type': 'inAppPurchases', 'id': iap}},
            'baseTerritory': {'data': {'type': 'territories', 'id': base}},
            'manualPrices': {'data': [{'type': 'inAppPurchasePrices', 'id': i} for i in ids]}}},
        'included': [{'type': 'inAppPurchasePrices', 'id': i,
                      'attributes': {'startDate': x['inicio'], 'endDate': x['fim']},
                      'relationships': {
                          'inAppPurchaseV2': {'data': {'type': 'inAppPurchases', 'id': iap}},
                          'inAppPurchasePricePoint': {'data': {'type': 'inAppPurchasePricePoints', 'id': x['ponto']}}}}
                     for i, x in zip(ids, novo)]})
    print('Depois:')
    calendario(api('GET', f'/v2/inAppPurchases/{iap}/iapPriceSchedule')['data']['id'])


def texto():
    agora = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=-3))).date().isoformat()
    if ACAO == 'texto_voltar' and agora < DATAS[1]:
        sys.exit(f'Ainda é {agora}: o texto do lançamento vale até 02/01. Nada foi mudado.')
    vs = api('GET', f'/v1/apps/{APP_ID}/appStoreVersions?filter[platform]=IOS&limit=10')['data']
    for v in vs:
        print(f"- versão {v['attributes']['versionString']}: {v['attributes']['appStoreState']}")
    no_ar = [v for v in vs if v['attributes']['appStoreState'] == 'READY_FOR_SALE']
    if not no_ar:
        sys.exit('Nenhuma versão no ar. Nada foi mudado.')
    # a Apple deixa versões antigas como READY_FOR_SALE: vale a de maior número
    ultima = max(no_ar, key=lambda v: [int(n) for n in v['attributes']['versionString'].split('.')])
    print('Versão no ar:', ultima['attributes']['versionString'])
    locs = api('GET', f"/v1/appStoreVersions/{ultima['id']}/appStoreVersionLocalizations")['data']
    for l in locs:
        print(f"- {l['attributes']['locale']}: texto atual = {l['attributes'].get('promotionalText')!r}")
    if ACAO not in TEXTOS:
        return
    alvo = next(l for l in locs if l['attributes']['locale'] == 'pt-BR')
    api('PATCH', f"/v1/appStoreVersionLocalizations/{alvo['id']}", json={'data': {
        'type': 'appStoreVersionLocalizations', 'id': alvo['id'],
        'attributes': {'promotionalText': TEXTOS[ACAO]}}})
    print('OK: texto pt-BR =', TEXTOS[ACAO])


if ACAO in TEXTOS:
    texto()
elif ACAO in ('preco_consultar', 'preco_mudar'):
    preco()
    if ACAO == 'preco_consultar':
        texto()
else:
    sys.exit('ACAO desconhecida: ' + ACAO)

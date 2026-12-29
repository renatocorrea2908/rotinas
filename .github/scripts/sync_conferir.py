"""Confere de fora o serviço de sincronização publicado FECHADO (MAX_CONTAS=0).
Imprime só status e o campo "error"; os códigos aleatórios nunca são impressos."""
import base64, secrets, sys, time
import requests

U = 'https://sync.fineapps.com.br'
cod = lambda p: p + base64.urlsafe_b64encode(secrets.token_bytes(32)).decode().rstrip('=')

fim = time.time() + 300  # DNS ou certificado novos: espera até 5 minutos
while True:
    try:
        requests.get(U + '/x', timeout=20)
        break
    except requests.RequestException as e:
        if time.time() > fim:
            sys.exit(f'sem resposta em 5 minutos: {type(e).__name__}')
        time.sleep(15)

falhas = 0
for nome, metodo, rota, h, corpo, status, erro in [
    ('rota desconhecida', 'GET', '/x', {}, None, 404, 'rota_desconhecida'),
    ('parear (vaga fechada)', 'POST', '/v1/pair', {'authorization': 'Bearer ' + cod('byhw_')}, {'reader_code': cod('byhr_'), 'consent_version': 'conferencia'}, 503, 'sem_vaga'),
    ('ler com código inválido', 'GET', '/v1/snapshot', {'authorization': 'Bearer ' + cod('byhr_')}, None, 401, 'codigo_invalido'),
]:
    r = requests.request(metodo, U + rota, headers=h, json=corpo, timeout=30)
    if rota == '/v1/pair' and r.status_code in (200, 201):  # vaga aberta: solta a que o teste ocupou
        d = requests.delete(U + '/v1/data', headers=h, timeout=30)
        print(f'vaga ocupada pelo teste, apagada: {d.status_code}')
    try:
        veio = r.json().get('error')
    except ValueError:
        veio = None
    ok = r.status_code == status and veio == erro
    falhas += not ok
    print(f"{'ok' if ok else 'FALHA'} {nome}: {r.status_code} error={veio if ok else str(veio)[:40]}")
sys.exit(1 if falhas else 0)

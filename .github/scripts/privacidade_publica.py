"""Só leitura: lê nas páginas públicas das lojas o que cada uma diz sobre coleta de dados do Be Your Hero."""
import re, html, requests
UA = {'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'pt-BR,pt;q=0.9'}
def texto(url):
    r = requests.get(url, headers=UA, timeout=60)
    t = html.unescape(re.sub(r'<script.*?</script>|<style.*?</style>', ' ', r.text, flags=re.S))
    t = re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', t))
    print('==', url, 'HTTP', r.status_code, len(t), 'bruto', len(r.text)); return t, r.text
t, raw = texto('https://apps.apple.com/br/app/be-your-hero/id6836347782')
for pat in ['Dados não coletados', 'Data Not Collected', 'não coleta', 'Privacidade do app', 'App Privacy']:
    for m in list(re.finditer(pat, t))[:2]:
        print(f'  APPLE [{pat}]:', t[max(0, m.start()-200):m.end()+300])
for pat in ['DATA_NOT_COLLECTED', 'privacyTypes', 'Data Not Collected', 'Dados não coletados', 'nao-coletados']:
    for m in list(re.finditer(pat, raw))[:2]:
        print(f'  APPLE bruto [{pat}]:', raw[max(0, m.start()-200):m.end()+300].replace(chr(10), ' '))
t, raw = texto('https://play.google.com/store/apps/details?id=fineapps.beyourhero&hl=pt_BR&gl=BR')
for pat in ['Nenhum dado coletado', 'Nenhum dado compartilhado', 'Segurança dos dados', 'não coleta', 'não compartilha']:
    for m in list(re.finditer(pat, t))[:2]:
        print(f'  PLAY [{pat}]:', t[m.end():m.end()+900])
for pat in ['Nenhum dado coletado', 'No data collected', 'Nenhum dado compartilhado']:
    print('  PLAY bruto contém', repr(pat), pat in raw)

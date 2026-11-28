"""Só leitura: baixa a página pública de ajuda do Google Play sobre "merchant of record" e mostra o trecho do Brasil."""
import re, html, requests
for url in ['https://support.google.com/googleplay/android-developer/answer/138000?hl=en',
            'https://support.google.com/googleplay/android-developer/answer/138000?hl=pt-BR']:
    r = requests.get(url, timeout=60, headers={'User-Agent': 'Mozilla/5.0'})
    t = html.unescape(re.sub(r'<[^>]+>', ' ', r.text)); t = re.sub(r'\s+', ' ', t)
    print('==', url, 'HTTP', r.status_code, len(t))
    for m in re.finditer(r'merchant of record|vendedor registrado|comerciante', t, re.I):
        print('  ...', t[max(0, m.start()-300):m.end()+300])
        break
    for m in re.finditer(r'Brazil|Brasil', t):
        print('  BR:', t[max(0, m.start()-250):m.end()+250])

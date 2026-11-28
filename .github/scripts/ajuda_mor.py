"""Só leitura: lê a página pública de ajuda do Google Play sobre relatórios e mostra onde fica o 'Copiar URI do Cloud Storage'."""
import re, html, requests
for url in ['https://support.google.com/googleplay/android-developer/answer/6135870?hl=pt-BR',
            'https://support.google.com/googleplay/android-developer/answer/6135870?hl=en']:
    r = requests.get(url, timeout=60, headers={'User-Agent': 'Mozilla/5.0'})
    t = html.unescape(re.sub(r'<script.*?</script>|<style.*?</style>', ' ', r.text, flags=re.S))
    t = re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', t))
    print('==', url, 'HTTP', r.status_code, len(t))
    for pat in [r'Cloud Storage', r'Baixar relatórios|Download reports', r'Copiar|Copy']:
        for m in list(re.finditer(pat, t))[:3]:
            print(f'  [{pat}] ...', t[max(0, m.start()-350):m.end()+350])

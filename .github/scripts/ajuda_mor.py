"""Só leitura: lê páginas públicas do Google sobre quem é o vendedor ("merchant of record") nas vendas da Play."""
import re, html, requests
def texto(url):
    r = requests.get(url, timeout=60, headers={'User-Agent': 'Mozilla/5.0'})
    t = html.unescape(re.sub(r'<script.*?</script>|<style.*?</style>', ' ', r.text, flags=re.S))
    t = re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', t))
    print('==', url, 'HTTP', r.status_code, len(t)); return t
t = texto('https://play.google/developer-distribution-agreement/')
for pat in [r'Merchant of Record', r'as your agent', r'agent', r'Brazil|Brasil', r'Google Commerce Limited|Google Payment']:
    for m in list(re.finditer(pat, t))[:3]:
        print(f'  [{pat}] ...', t[max(0, m.start()-400):m.end()+400])
t = texto('https://support.google.com/googleplay/android-developer/answer/138000?hl=en')
i = t.find('merchant of record')
print('  LISTA de países com seção própria:', re.findall(r'(\b[A-Z][a-z]+(?: [A-Z][a-z]+)*) (?:All developers|Developers)', t)[:80])

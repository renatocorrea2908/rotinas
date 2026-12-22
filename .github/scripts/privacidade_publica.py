"""Só leitura: lê nas páginas públicas das lojas o que cada uma diz sobre coleta de dados do Be Your Hero.
O repositório é público: o registro NUNCA copia trecho da página (a ficha mostra dados de contato do desenvolvedor).
Imprime só o código HTTP e sim/não para cada frase procurada."""
import html, re, requests
UA = {'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'pt-BR,pt;q=0.9'}
PAGINAS = {
    'APPLE': ('https://apps.apple.com/br/app/be-your-hero/id6836347782',
              ['DATA_NOT_COLLECTED', 'Dados não coletados', 'Data Not Collected']),
    'PLAY': ('https://play.google.com/store/apps/details?id=fineapps.beyourhero&hl=pt_BR&gl=BR',
             ['Nenhum dado foi coletado', 'Nenhum dado coletado', 'Os dados não são compartilhados', 'No data collected']),
}
for loja, (url, frases) in PAGINAS.items():
    r = requests.get(url, headers=UA, timeout=60)
    visivel = html.unescape(re.sub(r'<[^>]+>', ' ', r.text))
    visivel = re.sub(r'\s+', ' ', visivel)
    print(loja, 'HTTP', r.status_code)
    for f in frases:
        print(f'  contém {f!r}:', 'sim' if f in visivel or f in r.text else 'não')

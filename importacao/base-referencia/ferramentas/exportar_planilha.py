import openpyxl, json, re, unicodedata
import sys
# Uso: python exportar_planilha.py <planilha.xlsx> <pasta de saída>
# Exemplo: python ferramentas/exportar_planilha.py ..\\Manutencao_preventiva_Top100_Blumenau.xlsx app/src/lib/referencia
wb = openpyxl.load_workbook(sys.argv[1] if len(sys.argv) > 1 else 'Manutencao_preventiva_Top100_Blumenau.xlsx')
import os
OUT = (sys.argv[2] if len(sys.argv) > 2 else 'referencia')
os.makedirs(OUT, exist_ok=True)
OUT = os.path.join(OUT, '')
def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii','ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+','-',s).strip('-')
TAGRE = re.compile(r'\((M|T|R|\?|P)\)')
def tag(v):
    t = TAGRE.findall(v or '')
    # a pior confiança presente na célula
    for x in ['?','R','P','T','M']:
        if x in t: return {'?':'confirmar','R':'mercado','P':'oficina','T':'tecnica','M':'manual'}[x]
    return 'sem_tag'
CAMPOS = {6:'comando',7:'oleo_especificacao',8:'oleo_litros',9:'revisao',10:'filtro_oleo',11:'filtro_ar',
          12:'filtro_combustivel',13:'filtro_cabine',14:'correia',15:'fluido_freio',16:'arrefecimento',17:'freios',
          18:'amortecedores',19:'pneus',20:'palheta',21:'observacoes',22:'pratica_oleo',23:'pratica_filtros',
          24:'pratica_fluido_freio',25:'ressalva_app'}
def num(s): return int(s.replace('.','')) if s else None
ws = wb['Base completa (app)']
modelos=[]; ids={}
for r in range(5, ws.max_row+1):
    v=[c.value for c in ws[r]]
    if not v[0]: continue
    ger=str(v[3] or ''); anos=re.findall(r'(19|20)(\d\d)', ger)
    anos=[int(a+b) for a,b in anos]
    ai = min(anos) if anos else None
    af = max(anos) if len(anos)>1 else None
    if re.search(r'em diante|atual|–\s*$|presente', ger): af=None
    base=f"{slug(v[1])}-{slug(v[2])}-{slug(v[4])[:40]}"
    n=ids.get(base,0)+1; ids[base]=n
    rev=str(v[8] or ''); m=re.search(r'(\d{1,3}(?:\.\d{3})+)\s*km', rev); mm=re.search(r'(\d+)\s*meses', rev)
    lit=str(v[7] or ''); ml=re.search(r'(\d+(?:,\d+)?)\s*L', lit)
    item={'id': base if n==1 else f"{base}-{n}", 'posicao_ranking':int(v[0]), 'marca':v[1], 'modelo':v[2],
          'geracao':ger, 'ano_inicio':ai, 'ano_fim':af, 'motor':v[4],
          'revisao_km': num(m.group(1)) if m else None, 'revisao_meses': int(mm.group(1)) if mm else None,
          'oleo_litros_num': float(ml.group(1).replace(',','.')) if ml else None,
          'campos':{}}
    for i,k in CAMPOS.items():
        t=v[i-1]
        if t: item['campos'][k]={'valor':str(t),'confianca':tag(str(t))}
    modelos.append(item)
json.dump(modelos, open(OUT+'modelos.json','w'), ensure_ascii=False, indent=1)
ws=wb['Padrões preventivos gerais']; pad=[]
for r in range(5, ws.max_row+1):
    v=[c.value for c in ws[r]]
    if not v[0]: continue
    pad.append({'id':slug(v[0]),'item':v[0],'recomendacao':v[1],'quem_recomenda':v[2],'lembrete_app':v[3],'ressalva':v[4],'fonte':v[5]})
json.dump(pad, open(OUT+'padroes.json','w'), ensure_ascii=False, indent=1)
ws=wb['Defeitos crônicos']; de=[]
ORIG={'Imprensa':'donos','Mecânicos':'mecanicos','Compilação':'compilacao_ia','Reconhecido':'montadora','Mesma':'mesma_mecanica'}
for r in range(5, ws.max_row+1):
    v=[c.value for c in ws[r]]
    if not v[0]: continue
    o=next(val for k,val in ORIG.items() if str(v[8]).startswith(k))
    de.append({'id':len(de)+1,'posicao_ranking':int(v[0]),'marca':v[1],'modelo':v[2],'defeito':v[3],'versoes':v[4],'sintoma':v[5],
               'verificar':v[6],'gravidade':{'Alta':'alta','Média':'media','Baixa':'baixa'}[v[7]],'origem':o,'origem_texto':v[8],'fonte':v[9]})
json.dump(de, open(OUT+'defeitos.json','w'), ensure_ascii=False, indent=1)
ws=wb['Fontes']; fo=[{'titulo':ws.cell(r,1).value,'url':ws.cell(r,2).value} for r in range(2,ws.max_row+1) if ws.cell(r,1).value]
json.dump(fo, open(OUT+'fontes.json','w'), ensure_ascii=False, indent=1)
print(f'{len(modelos)} modelos, {len(pad)} padrões, {len(de)} defeitos, {len(fo)} fontes exportados')

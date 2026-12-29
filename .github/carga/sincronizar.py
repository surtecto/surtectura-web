"""Carga desde Drive: una carpeta por sección, una por obra, y adentro las fotos y los planos.
Escribe carga/ (imágenes ya achicadas), carga.js (la lee la web) y carga.json (la lee la Deriva)."""
import hashlib, html, io, json, os, re, shutil, subprocess, sys, tempfile, time, unicodedata, urllib.request, zipfile
from datetime import datetime, timedelta

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.environ.get('RAIZ') or os.path.dirname(os.path.dirname(AQUI))
CONF = json.load(open(os.path.join(AQUI, 'config.json')))
# lo que ya estaba en la web, reconocido por su contenido: obra -> huella -> nombre, epígrafe, etapa
_o = os.path.join(AQUI, 'originales.json')
ORIG = json.load(open(_o)) if os.path.exists(_o) else {}
LADO, PAGINAS = 1800, 12
MESES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split()
avisos = []


def pide(url, intentos=4):
    for i in range(intentos):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'es'}), timeout=120) as r:
                return r.read()
        except Exception:
            if i == intentos - 1:
                raise
            time.sleep(3 * 2 ** i)


def lista(carpeta):
    """[(id, nombre, es_carpeta)] de una carpeta compartida por enlace."""
    t = pide(f'https://drive.google.com/embeddedfolderview?id={carpeta}#list').decode('utf-8', 'replace')
    if 'flip-entries' not in t and 'flip-list' not in t and 'folderview' not in t:
        raise RuntimeError('la carpeta no se puede leer: tiene que estar compartida como «cualquiera con el enlace»')
    r = []
    for b in re.split(r'(?=<div class="flip-entry")', t)[1:]:
        h = re.search(r'href="([^"]+)"', b)
        n = re.search(r'class="flip-entry-title">(.*?)</div>', b, re.S)
        i = re.search(r'id="entry-([\w-]+)"', b)
        if h and n and i:
            r.append((i[1], html.unescape(re.sub(r'<[^>]+>', '', n[1])).strip(), '/folders/' in h[1], h[1]))
    return r


def llano(t):
    t = unicodedata.normalize('NFD', t.lower())
    return re.sub(r'[^a-z0-9]+', '-', ''.join(c for c in t if unicodedata.category(c) != 'Mn')).strip('-')


# ---- qué es cada archivo, por la subcarpeta o por el nombre ----
PISTAS = [('p', r'planos?|plantas?|cortes?|vistas?|fachadas?|detalles?|implantacion|techos?'),
          ('d', r'dibujos?|croquis|lapiz|bocetos?|mano-alzada|acuarelas?'),
          ('m', r'modelos?|maquetas?|renders?|3d'),
          ('a', r'antes|terreno|existente|relevamiento'),
          ('o', r'en-obra|proceso|construccion|obrador|avance'),
          ('h', r'el-lugar|terminad[ao]s?|final|habitad[ao]')]


def etapa(t):
    t = llano(t)
    for k, p in PISTAS:
        if re.search(rf'(^|-)({p})(-|$)', t):
            return k


def pie_y_fecha(nombre, exif):
    """El nombre del archivo es el epígrafe. Los que pone el teléfono se cambian por el mes y el año."""
    b = re.sub(r'\.\w{2,5}$', '', nombre).replace('_', ' ').strip()
    m = re.search(r'(?<!\d)((?:19|20)\d\d)[-. ]?(\d\d)?[-. ]?(\d\d)?(?!\d)', b) or re.search(r'(?<!\d)((?:19|20)\d\d)(\d\d)(\d\d)', b)
    a, me = (int(m[1]), int(m[2]) if m[2] and 1 <= int(m[2]) <= 12 else None) if m else (None, None)
    if not a and exif:
        a, me = exif
    if a and not 1950 <= a <= datetime.now().year + 1:
        a = me = None
    aut = re.match(r'(?i)^(img|dsc|dscn|pxl|p|whatsapp|wa|foto|photo|image|imagen|screenshot|captura|scan|doc|\d)[\s\-.\d]*', b)
    libre = re.sub(r'[\d\W]+', '', re.sub(r'(?i)whatsapp|image|img|dsc|pxl|scan|captura|foto|photo|imagen|wa|at|am|pm|copia|copy|mp|night|portrait', '', b))
    if aut and len(libre) < 4:
        b = ''
    else:
        b = re.sub(r'^\d{1,2}[\s.)-]+(?=\D)', '', b)          # 01 Planta -> Planta
        b = re.sub(r'\s*\(\d+\)$', '', b)
        b = re.sub(r'^((?:19|20)\d\d)([-. ]\d\d){0,2}[\s\-.]+', '', b).strip(' -.') or b
        b = b[:1].upper() + b[1:]
    f = (f'{MESES[me - 1].capitalize()} de {a}' if me else str(a)) if a else ''
    if not b:
        b = f
    elif f and str(a) not in b:
        b += f', {f[0].lower() + f[1:]}'
    return b, a


def abre_imagen(datos):
    from PIL import Image, ImageCms, ImageOps
    try:
        import pillow_heif
        pillow_heif.register_heif_opener()
    except ImportError:
        pass
    Image.MAX_IMAGE_PIXELS = 400_000_000
    im = Image.open(io.BytesIO(datos))
    fecha = None
    try:
        e = im.getexif()
        s = e.get_ifd(0x8769).get(36867) or e.get(306)
        if s:
            fecha = int(s[:4]), int(s[5:7])
    except Exception:
        pass
    icc = im.info.get('icc_profile')
    im = ImageOps.exif_transpose(im)
    if im.mode in ('RGBA', 'LA', 'P'):
        im = im.convert('RGBA')
        f = Image.new('RGBA', im.size, 'white')
        im = Image.alpha_composite(f, im)
        icc = None
    im = im.convert('RGB')
    if icc:
        try:
            im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(icc)), ImageCms.createProfile('sRGB'))
        except Exception:
            pass
    return im, fecha


def guarda(im, donde):
    im.thumbnail((LADO, LADO))
    os.makedirs(os.path.dirname(donde), exist_ok=True)
    im.save(donde, 'JPEG', quality=82, progressive=True)     # se guarda sin la ubicación ni los datos del teléfono
    return im.size


def baja(i):
    return pide(f'https://drive.usercontent.google.com/download?id={i}&export=download&confirm=t')


def procesa(i, nombre, carpeta, viejo):
    """Devuelve las imágenes de un archivo; si ya estaba bajado no lo vuelve a bajar."""
    if i in viejo and (viejo[i].get('o') or all(os.path.exists(os.path.join(RAIZ, p['src'])) and p['src'].startswith(carpeta + '/') for p in viejo[i]['img'])):
        return viejo[i]
    datos, base, r, fecha = baja(i), f'{carpeta}/{re.sub("[^A-Za-z0-9]", "", i)[:18]}', [], None
    o = ORIG.get(carpeta.split('/')[-1], {}).get(hashlib.sha256(datos).hexdigest()[:20])
    if o:
        return {'img': [{'src': o['n'], 'w': o['w'], 'h': o['h']}], 'o': 1}
    if datos[:5] == b'%PDF-':
        with tempfile.TemporaryDirectory() as t:
            open(t + '/a.pdf', 'wb').write(datos)
            subprocess.run(['pdftoppm', '-r', '130', '-l', str(PAGINAS), '-scale-to', '2400', '-jpeg', t + '/a.pdf', t + '/p'], check=True, timeout=300)
            for n, f in enumerate(sorted(x for x in os.listdir(t) if x.startswith('p')), 1):
                im, _ = abre_imagen(open(f'{t}/{f}', 'rb').read())
                w, h = guarda(im, os.path.join(RAIZ, f'{base}-{n}.jpg'))
                r.append({'src': f'{base}-{n}.jpg', 'w': w, 'h': h})
        return {'img': r, 'pdf': 1}
    im, fecha = abre_imagen(datos)
    w, h = guarda(im, os.path.join(RAIZ, base + '.jpg'))
    return {'img': [{'src': base + '.jpg', 'w': w, 'h': h}], 'fecha': fecha}


def texto(i, nombre, url):
    """Un documento de Google, un Word o un .txt."""
    if 'docs.google.com/document' in url:
        t = pide(f'https://docs.google.com/document/d/{i}/export?format=txt').decode('utf-8-sig', 'replace')
    else:
        d = baja(i)
        if d[:2] == b'PK':
            x = zipfile.ZipFile(io.BytesIO(d)).read('word/document.xml').decode()
            t = '\n'.join(html.unescape(''.join(re.findall(r'<w:t[^>]*>([^<]*)</w:t>', p))) for p in re.findall(r'<w:p[ >].*?</w:p>', x, re.S))
        else:
            t = d.decode('utf-8-sig', 'replace')
    return [p.strip() for p in t.replace('\r', '').split('\n') if p.strip()]


IMG = r'(?i)\.(jpe?g|png|webp|heic|heif|tiff?|bmp|gif|pdf)$'
ES_TXT = lambda n, u: 'docs.google.com/document' in u or re.search(r'(?i)\.(txt|docx)$', n)
ORDEN = 'adpmoh'


def obra(idc, carpeta, viejo, nuevo, seccion):
    s = {'docs': []}
    sl = carpeta.split('/')[-1]
    mios = {o['n']: o for o in ORIG.get(sl, {}).values()}

    def anda(c, et, nivel):
        for i, n, esc, u in sorted(lista(c), key=lambda x: [int(t) if t.isdigit() else t for t in re.split(r'(\d+)', llano(x[1]))]):
            try:
                if esc:
                    if nivel < 3:
                        anda(i, etapa(n) or et, nivel + 1)
                elif ES_TXT(n, u):
                    s['texto'] = ' '.join(texto(i, n, u))[:4000]
                elif re.search(IMG, n) or not re.search(r'\.\w{2,5}$', n):
                    p = procesa(i, n, carpeta, viejo)
                    nuevo[i] = p
                    pie, a = pie_y_fecha(n, p.get('fecha'))
                    og = mios.get(p['img'][0]['src']) if p.get('o') else None
                    if og:
                        a = None
                        if n == og['f']:
                            pie = og['pie']
                    num = re.match(r'(\d{1,3})[\s.)-]', n)
                    k = et or etapa(re.sub(r'\.\w+$', '', n)) or (og and og['e']) or ('p' if p.get('pdf') else 'd' if seccion == 'proyectos' else 'h')
                    for q, im in enumerate(p['img'], 1):
                        s['docs'].append([im['src'], k, pie + (f', lámina {q}' if len(p['img']) > 1 else ''), im['w'], im['h'], a, 1 if og else 0, (0, int(num[1])) if num else (1, a or 0)])
                    if re.search(r'(^|-)(portada|lente|tapa)(-|$)', llano(n)) and p['img']:
                        s['portada'] = p['img'][0]['src']
                        limpio = re.sub(r'(?i)\b(portada|lente|tapa)\b[\s,.-]*', '', pie).strip()
                        s['docs'][-1][2] = limpio[:1].upper() + limpio[1:] if limpio else 'El lugar'
                else:
                    avisos.append(f'{n}: ese tipo de archivo no se puede mostrar; sirven fotos, PDF y textos')
            except Exception as e:
                if i in viejo:                                 # si hoy no se pudo bajar, queda lo de antes
                    nuevo[i] = viejo[i]
                avisos.append(f'{n}: no se pudo cargar ({type(e).__name__})')
                print('  !', n, repr(e))
    anda(idc, None, 0)
    s['docs'].sort(key=lambda d: (ORDEN.index(d[1]), d[7]))
    s['docs'] = [d[:7] for d in s['docs']]
    tengo = {d[0] for d in s['docs'] if d[6]}
    if mios:
        print(f'    originales: {len(tengo)} de {len(mios)}')
    if sl in CONF.get('completas', []):
        if s['docs']:
            s['completo'] = 1                                  # esta obra se arma sólo con lo que hay en Drive
            s['fuera'] = sorted({u for n, o in mios.items() if n not in tengo for u in o.get('l', [])} - {u for n, o in mios.items() if n in tengo for u in o.get('l', [])})
        else:
            avisos.append(f'{sl}: la carpeta está vacía, así que quedó como estaba')
    else:
        s['docs'] = [d for d in s['docs'] if not d[6]]         # todavía no se pasó: lo que ya está en la web no se repite
    return s


def main():
    ruta = os.path.join(RAIZ, 'carga.json')
    ant = json.load(open(ruta)) if os.path.exists(ruta) else {}
    viejo, nuevo = ant.get('archivos', {}), {}
    if not CONF.get('carpeta'):
        return print('Falta la carpeta')
    try:
        raiz = lista(CONF['carpeta'])
    except Exception as e:
        print('No se pudo leer la carpeta de Drive:', e)
        return
    if not any(x[2] for x in raiz):
        return print('La carpeta de Drive está vacía o no está compartida: no se toca nada')
    C = {'obras': {}, 'nuevas': [], 'textos': [], 'videos': []}
    SEC = {'pampa': ('obras', 'Pampa'), 'borde': ('obras', 'Borde'), 'urbana': ('obras', 'Urbana'), 'agrupadas': ('obras', 'Agrupadas'), 'proyectos': ('proyectos', ''), 'mi-lugar': ('mi-lugar', '')}
    conocidas = CONF['obras']

    def grupo(c, sec, g):
        for i, n, esc, u in lista(c):
            if not esc or n.startswith(('_', '.')):
                continue
            m = re.search(r'\s*\(?((?:19|20)\d\d)\)?\s*$', n)
            nom = n[:m.start()].strip() if m else n
            sl = conocidas.get(llano(nom)) or llano(nom)
            if not sl:
                continue
            print('·', nom)
            s = obra(i, 'carga/' + sl, viejo, nuevo, sec)
            if not s['docs'] and not s.get('texto'):
                continue
            if sl in conocidas.values():
                if sl in C['obras']:                            # dos carpetas con el mismo nombre se suman
                    C['obras'][sl]['docs'] += s['docs']
                else:
                    C['obras'][sl] = s
            elif not s['docs']:
                avisos.append(f'{nom}: aparece cuando tenga al menos una imagen')
            else:
                an = sorted({d[5] for d in s['docs'] if d[5]} | ({int(m[1])} if m else set())) or [datetime.now().year]
                gg = g or next((x for x in ('Pampa', 'Borde', 'Urbana', 'Agrupadas') if llano(x) in llano(nom)), '')
                C['nuevas'].append({'id': sl, 'n': nom, 'sec': sec, 'g': g if sec == 'obras' else gg, 'y': an, **s})
    try:
        for i, n, esc, u in raiz:
            k = re.sub(r'^\d+-', '', llano(n))
            if esc and k == 'obras':
                for j, m, e2, _ in lista(i):
                    if e2 and re.sub(r'^\d+-', '', llano(m)) in SEC:
                        grupo(j, *SEC[re.sub(r'^\d+-', '', llano(m))])
            elif esc and k in SEC:
                grupo(i, *SEC[k])
            elif esc and k == 'textos':
                for j, m, e2, v in lista(i):
                    if e2 or m.startswith('_') or not ES_TXT(m, v):
                        continue
                    tit = re.sub(r'\.(txt|docx)$', '', m)
                    p = texto(j, m, v)
                    if p and llano(p[0]) == llano(tit):
                        p = p[1:]
                    if p:
                        C['textos'].append({'id': llano(tit), 't': tit, 'p': p})
            elif esc and k == 'conversaciones':
                for j, m, e2, v in lista(i):
                    if not e2 and ES_TXT(m, v) and not m.startswith('_'):
                        for r in texto(j, m, v):
                            y = re.search(r'(?:youtu\.be/|v=|shorts/|live/)([\w-]{11})', r)
                            if y:
                                t = re.sub(r'https?://\S+', '', r).strip(' -:,|')
                                a = re.search(r'(?:19|20)\d\d', t)
                                C['videos'].append([y[1], a[0] if a else '', re.sub(r'^\s*(19|20)\d\d[\s\-:,.]*', '', t) or 'Conversación', ''])
    except Exception as e:
        print('Se cortó la lectura de Drive, queda todo como estaba:', repr(e))
        sys.exit(0)
    usadas = {p['src'] for v in nuevo.values() for p in v['img']}
    for d, _, fs in os.walk(os.path.join(RAIZ, 'carga')):
        for f in fs:
            r = os.path.relpath(os.path.join(d, f), RAIZ)
            if r not in usadas:
                os.remove(os.path.join(RAIZ, r))
    C['avisos'], C['archivos'] = sorted(set(avisos)), nuevo
    pre = {k: v for k, v in ant.items() if k != 'fecha'}
    # GitHub apaga la rutina si pasan 60 días sin movimiento: a los 40 se deja una marca
    vencida = not ant.get('fecha') or datetime.fromisoformat(ant['fecha']) < datetime.now() - timedelta(days=40)
    if json.loads(json.dumps(C)) == pre and not vencida:
        return print('Sin novedades')
    C['fecha'] = datetime.now().isoformat(timespec='minutes')
    json.dump(C, open(ruta, 'w'), ensure_ascii=False, indent=1)
    web = {k: v for k, v in C.items() if k != 'archivos'}
    open(os.path.join(RAIZ, 'carga.js'), 'w').write('window.CARGA=' + json.dumps(web, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') + ';\n')
    print('Cargado:', sum(len(o['docs']) for o in [*C['obras'].values(), *C['nuevas']]), 'imágenes;', len(C['nuevas']), 'obras nuevas')
    for a in C['avisos']:
        print('  aviso:', a)


if __name__ == '__main__':
    main()

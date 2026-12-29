# Kiểm bản dịch: mọi câu qua $t() phải có trong src/core/en.js, đủ biến; câu tiếng Việt nào chưa bọc thì báo.  python3 tools/dich.py [-l: liệt kê câu thiếu]
import glob, json, re, subprocess, sys
VN = re.compile(r'[àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ]', re.I)
def tok(s):  # (đầu, cuối, dấu mở, các chỗ ${}) của mọi chuỗi ngoài chú thích
    R, n = [], len(s)
    def code(i, stop):
        prev = ''
        while i < n:
            c = s[i]
            if stop and c == stop: return i
            if c == '{': i = code(i + 1, '}') + 1; prev = '}'; continue
            if s.startswith('//', i): j = s.find('\n', i); i = n if j < 0 else j; continue
            if s.startswith('/*', i): i = s.find('*/', i) + 2; continue
            if c == '/' and (prev in '(,=:[!&|?{};' or prev == ''):
                j, cl = i + 1, False
                while s[j] != '/' or cl:
                    if s[j] == '\\': j += 1
                    elif s[j] == '[': cl = True
                    elif s[j] == ']': cl = False
                    j += 1
                i = j + 1; prev = '/'; continue
            if c in '\'"`':
                j, H = i + 1, []
                while s[j] != c:
                    if s[j] == '\\': j += 2
                    elif c == '`' and s.startswith('${', j): k = code(j + 2, '}') + 1; H.append((j - i, k - i)); j = k
                    else: j += 1
                R.append((i, j + 1, c, H)); i = j + 1; prev = c; continue
            if not c.isspace(): prev = c
            i += 1
        return n
    code(0, None); return R
def khoa(q, H):
    o, p = '', 1
    for i, (a, b) in enumerate(H): o += q[p:a] + '{%d}' % i; p = b
    return (o + q[p:-1]).replace("\\'", "'")
EN = json.loads(subprocess.check_output(['node', '-e', "import('./src/core/en.js').then((m)=>console.log(JSON.stringify(m.EN)))"])); K, bo = {}, []
SKIP = {'tiệm', 'máy', 'trước trò', 'thua trò ', 'sau trò', 'thoát', 'sáng', 'ngủ', 'ngã', 'tệp', 'đo máy', 'thành phố', 'người', 'đổi tiếng', 'chưa khai báo ', 'Tiếng Việt'}
for f in sorted(glob.glob('src/**/*.js', recursive=True)):
    if f == 'src/core/en.js' or f.endswith('signs.js'): continue
    s = open(f).read()
    for a, b, c, H in tok(s):
        q = s[a:b]; k = khoa(q, H)
        if s[max(0, a - 3):a] == '$t(' or s[max(0, a - 2):a] == '$t': K.setdefault(k, f)
        elif VN.search(re.sub(r'\{\d+\}', '', k)) and k not in SKIP and s[max(0, a - 4):a] != 'ten(' and not re.search(r'<h1>VẮNG</h1>', k): bo.append((f, k[:90]))
thieu = [k for k in K if k not in EN]; lech = [k for k in K if k in EN and set(re.findall(r'\{\d+\}', k)) != set(re.findall(r'\{\d+\}', EN[k]))]; thua = [k for k in EN if k not in K]; con = [k for k in K if k in EN and VN.search(EN[k].replace('VẮNG', ''))]
print(len(K), 'câu;', 'thiếu', len(thieu), '· lệch biến', len(lech), '· thừa', len(thua), '· còn dấu tiếng Việt', len(con), '· chưa bọc', len(bo))
if '-l' in sys.argv: print(json.dumps(thieu, ensure_ascii=False, indent=0))
for n, L in (('lệch', lech), ('thừa', thua), ('còn dấu', con), ('chưa bọc', bo)):
    for k in L[:30]: print(' ', n, k)

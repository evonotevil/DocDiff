# 2.0 QA：Word 自动编号配对夹具（numbering.xml 真编号）。用法：python3 scripts/make-numbering-200.py <输出目录>
# 生成成对文件：letter-dot（a.）、letter-paren（(a)）、upper-dot（A.）、decimal（1.）、plain（无编号无关）、cross（同号但跨对齐区）
import sys, os, zipfile
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
def esc(s): return s.replace('&','&amp;').replace('<','&lt;').replace('>','&gt;')
def para(t, num=False): return f'<w:p>{"<w:pPr><w:numPr><w:ilvl w:val=\"0\"/><w:numId w:val=\"1\"/></w:numPr></w:pPr>" if num else ""}<w:r><w:t xml:space="preserve">{esc(t)}</w:t></w:r></w:p>'
def numbering(fmt, text): return f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:numbering xmlns:w="{W}"><w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="{fmt}"/><w:lvlText w:val="{text}"/></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>'
def build(path, paras, fmt, text):
    doc = f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:document xmlns:w="{W}"><w:body>{"".join(paras)}<w:sectPr/></w:body></w:document>'
    ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/></Types>'
    rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/></Relationships>'
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('[Content_Types].xml', ct)
        z.writestr('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>')
        z.writestr('word/_rels/document.xml.rels', rels)
        z.writestr('word/document.xml', doc)
        z.writestr('word/numbering.xml', numbering(fmt, text))
HEAD, TAIL = para('Intro paragraph stays the same in both versions.'), para('Closing paragraph stays the same in both versions.')
OLD = 'Supplier delivers goods to the warehouse each Monday morning.'
NEW = 'Customer collects finished products from the factory every Friday afternoon at its own cost.'
for name, fmt, text in [('letter-dot', 'lowerLetter', '%1.'), ('letter-paren', 'lowerLetter', '(%1)'), ('upper-dot', 'upperLetter', '%1.'), ('decimal', 'decimal', '%1.')]:
    build(f'{OUT}/{name}-A.docx', [HEAD, para(OLD, True), TAIL], fmt, text)
    build(f'{OUT}/{name}-B.docx', [HEAD, para(NEW, True), TAIL], fmt, text)
build(f'{OUT}/plain-A.docx', [HEAD, para('Apples oranges apricots bananas peaches berries plums grapes.'), TAIL], 'decimal', '%1.')
build(f'{OUT}/plain-B.docx', [HEAD, para('Trains boats airplanes trucks cars helicopters carts wagons.'), TAIL], 'decimal', '%1.')
# 跨对齐区：A 的 a. 在中段之前，B 的 a. 在中段之后（中间有相同的锚定段），不应跨区配对
MID = para('This anchor paragraph is identical and splits the alignment regions.')
build(f'{OUT}/cross-A.docx', [HEAD, para(OLD, True), MID, TAIL], 'lowerLetter', '%1.')
build(f'{OUT}/cross-B.docx', [HEAD, MID, para(NEW, True), TAIL], 'lowerLetter', '%1.')
print('ok')
# 2.0.0 QA 复测：多级编号。自动「1.11」对自动「11.1」不应配对；自动「1.11」对手写「1.11」应配对
build(f'{OUT}/ml-A.docx', [HEAD, para(OLD, True), TAIL], 'decimal', '1.11')
build(f'{OUT}/ml-B.docx', [HEAD, para(NEW, True), TAIL], 'decimal', '11.1')
build(f'{OUT}/mixed-A.docx', [HEAD, para(OLD, True), TAIL], 'decimal', '1.11')
build(f'{OUT}/mixed-B.docx', [HEAD, para('1.11 ' + NEW), TAIL], 'decimal', '%1.')

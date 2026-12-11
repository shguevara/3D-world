import string,json
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
f=TTFont('public/type.ttf')
class Pen(BasePen):
 def cmd(self,c,*pts):
  self.out+=c+' '+' '.join(str(round(p)) for t in pts for p in t)+' '
 def _moveTo(self,p):self.cmd('m',p)
 def _lineTo(self,p):self.cmd('l',p)
 def _qCurveToOne(self,p,q):self.cmd('q',q,p)
glyphs={}
for c in string.ascii_uppercase:
 g=f.getGlyphSet()[f.getBestCmap()[ord(c)]]
 p=Pen(None)
 p.out=''
 g.draw(p)
 glyphs[c]=dict(ha=g.width,o=p.out.strip())
json.dump(dict(glyphs=glyphs,resolution=f['head'].unitsPerEm,boundingBox=dict(yMax=1000,yMin=0),underlineThickness=10),open('letters.json','w'))

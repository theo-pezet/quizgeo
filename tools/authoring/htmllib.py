# csslib, avec du code HTML affiché ; N = nom accessible, lu dans Chrome seulement (Firefox ne l'expose pas)
import csslib
from csslib import *
csslib.code=lambda s:dict(lang='html',src=csslib.src(s))
def name(sel,want): return f"('computedName' in Element.prototype?$('{sel}').computedName:{want!r})"
def N(p,s,sel,ch,ex,want=None): return W(p,s,name(sel,want or ch[0]),ch,ex,want or ch[0])
AE="(document.activeElement.id||document.activeElement.tagName)"

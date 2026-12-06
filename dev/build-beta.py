# 베타 페이지: docs/beta/index.html
# - 정식 앱과 기록이 섞이지 않게 저장 키를 따로 쓰고, 서비스 워커·홈 화면 설치는 하지 않는다.
import os
src = open('dev/beta.html', encoding='utf-8').read()
for a, b in [("var KEY='ttobomV1'", "var KEY='ttobomBetaV1'"),
             ("var OKEY='ttobomOpen'", "var OKEY='ttobomBetaOpen'"),
             ("'ttobomChar'", "'ttobomBetaChar'"),
             ("localStorage.removeItem('studyPlannerV1')", "0"),
             ('<div class="meta" id="tdt"></div>', '<div class="meta"><span id="tdt"></span> <span style="font-size:11px;font-weight:700;background:#e0507a;color:#fff;border-radius:6px;padding:1px 6px">BETA</span></div>')]:
    n = src.count(a)
    assert n >= 1, a
    src = src.replace(a, b)
src = src.replace('<style>', '<meta name="robots" content="noindex"><style>', 1)
os.makedirs('docs/beta', exist_ok=True)
open('docs/beta/index.html', 'w', encoding='utf-8').write(src)
print('베타 생성 완료: docs/beta/index.html')

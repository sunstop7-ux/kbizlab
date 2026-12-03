#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""style.css 를 다크 네이비 테마에서 라이트(페이퍼) 테마로 전환한다.
레이아웃·서체·여백 규칙은 건드리지 않고 색상 선언만 교체한다.
"""
import io
import os
import sys

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATH = os.path.join(BASE, "assets", "css", "style.css")

src = io.open(PATH, encoding="utf-8").read()

PAIRS = []


def rep(old, new):
    PAIRS.append((old, new))


# ---------------------------------------------------------------- palette
rep(""":root{
  --navy:#0D1F3C;
  --navy-2:#102447;
  --navy-3:#183259;
  --navy-deep:#081426;
  --paper:#F7F5F0;
  --paper-2:#F1EDE4;
  --white:#FFFFFF;
  --brass:#B8965A;
  --brass-lt:#D1B786;
  --brass-dk:#8C6E3C;
  --ink:#16191F;
  --ink-2:#3B4149;
  --muted:#6C7178;
  --rule:rgba(13,31,60,.16);
  --rule-soft:rgba(13,31,60,.09);
  --rule-light:rgba(232,226,212,.22);
  --rule-light-soft:rgba(232,226,212,.12);""",
""":root{
  /* light editorial palette — warm paper ground, navy ink, brass accents */
  --navy:#0D1F3C;
  --navy-2:#102447;
  --navy-3:#183259;
  --navy-deep:#081426;
  --paper:#FAF8F3;
  --paper-2:#F4F0E8;
  --sand:#EFE9DB;
  --white:#FFFFFF;
  --brass:#B8965A;
  --brass-lt:#C9AE7C;
  --brass-dk:#7A5F32;
  --ink:#1A1D23;
  --ink-2:#3B4149;
  --muted:#5F646B;
  --rule:#E0D8C8;
  --rule-soft:#EBE4D6;
  --rule-light:#DCD3C2;
  --rule-light-soft:#E7DFCF;""")

rep(":focus-visible{outline:2px solid var(--brass);outline-offset:3px}",
    ":focus-visible{outline:2px solid var(--brass-dk);outline-offset:3px}")

rep(".eyebrow--light{color:var(--brass-lt)}",
    ".eyebrow--light{color:var(--brass-dk)}")
rep(".lead--light{color:rgba(238,233,223,.76)}",
    ".lead--light{color:var(--ink-2)}")

# ---------------------------------------------------------------- buttons
rep(""".btn--gold{background:var(--navy);color:#F8F5EC;border-color:var(--navy)}""",
    """.btn--gold{background:var(--navy);color:#FAF8F3;border-color:var(--navy)}""")
rep(""".btn--ghost{border-color:rgba(247,245,240,.42);color:#F7F3E8;background:transparent}
.btn--ghost:hover{background:rgba(247,245,240,.1);border-color:rgba(247,245,240,.75)}""",
    """.btn--ghost{border-color:rgba(13,31,60,.30);color:var(--navy);background:transparent}
.btn--ghost:hover{background:rgba(13,31,60,.05);border-color:var(--navy)}""")
rep("""/* dark grounds: the primary action turns to warm paper */
.hero .btn--gold,.section--navy .btn--gold,.contact .btn--gold,.page-hero .btn--gold,.cta-band .btn--gold{
  background:#F6F2E7;color:var(--navy);border-color:#F6F2E7;
}
.hero .btn--gold:hover,.section--navy .btn--gold:hover,.contact .btn--gold:hover,.page-hero .btn--gold:hover,.cta-band .btn--gold:hover{
  background:#FFFFFF;border-color:#FFFFFF;
}
""",
    "")
rep(""".section--navy .link-arrow,.contact .link-arrow{color:#EFEADD;border-color:rgba(239,234,221,.4)}""",
    """.section--navy .link-arrow,.contact .link-arrow{color:var(--navy);border-color:rgba(13,31,60,.28)}""")

# ---------------------------------------------------------------- header
rep("""  display:flex;align-items:center;color:#F3EFE4;
  background:transparent;border-bottom:1px solid rgba(243,239,228,.16);""",
    """  display:flex;align-items:center;color:var(--navy);
  background:transparent;border-bottom:1px solid rgba(13,31,60,.10);""")
rep(""".site-header.is-solid{background:rgba(10,24,44,.97);border-bottom-color:rgba(232,226,212,.16);backdrop-filter:saturate(120%) blur(10px)}""",
    """.site-header.is-solid{background:rgba(250,248,243,.94);border-bottom-color:rgba(13,31,60,.12);backdrop-filter:saturate(120%) blur(12px)}""")
rep(""".brand{display:flex;align-items:center;gap:14px;color:#F7F3E8;min-width:0}""",
    """.brand{display:flex;align-items:center;gap:14px;color:var(--navy);min-width:0}""")
rep(""".brand__text{display:flex;flex-direction:column;line-height:1.25;padding-left:14px;border-left:1px solid rgba(232,226,212,.26)}
.brand__text span{font-size:11px;letter-spacing:.16em;color:rgba(232,226,212,.72);white-space:nowrap}""",
    """.brand__text{display:flex;flex-direction:column;line-height:1.25;padding-left:14px;border-left:1px solid rgba(13,31,60,.20)}
.brand__text span{font-size:11px;letter-spacing:.16em;color:var(--muted);white-space:nowrap}""")
rep("""  color:rgba(243,239,228,.82);white-space:nowrap;transition:color .2s;""",
    """  color:rgba(13,31,60,.80);white-space:nowrap;transition:color .2s;""")
rep(""".nav a::after{content:"";position:absolute;left:11px;right:11px;bottom:2px;height:1px;background:var(--brass-lt);""",
    """.nav a::after{content:"";position:absolute;left:11px;right:11px;bottom:2px;height:1px;background:var(--brass);""")
rep(""".nav a:hover{color:#fff}""", """.nav a:hover{color:var(--navy)}""")
rep("""  border-left:1px solid rgba(232,226,212,.26);
  color:rgba(232,226,212,.8);font-size:12.5px;font-weight:500;white-space:nowrap;transition:color .2s;
}
.nav__family:hover{color:#fff}
.nav__family i{font-style:normal;font-size:12px;color:var(--brass-lt);line-height:1}""",
    """  border-left:1px solid rgba(13,31,60,.20);
  color:rgba(13,31,60,.78);font-size:12.5px;font-weight:500;white-space:nowrap;transition:color .2s;
}
.nav__family:hover{color:var(--navy)}
.nav__family i{font-style:normal;font-size:12px;color:var(--brass-dk);line-height:1}""")
rep("""  border:1px solid rgba(184,150,90,.5);color:var(--brass-lt);""",
    """  border:1px solid rgba(184,150,90,.55);color:var(--brass-dk);""")
rep(""".nav a.nav__members:hover{background:rgba(184,150,90,.14);color:#FBF6E9;border-color:var(--brass-lt)}""",
    """.nav a.nav__members:hover{background:rgba(184,150,90,.14);color:var(--navy);border-color:var(--brass)}""")
rep(""".header-phone{font-size:13px;font-weight:600;color:#F7F3E8;letter-spacing:.02em}""",
    """.header-phone{font-size:13px;font-weight:600;color:var(--navy);letter-spacing:.02em}""")
rep("""  display:none;width:42px;height:42px;border:1px solid rgba(232,226,212,.3);
  align-items:center;justify-content:center;color:#F7F3E8;""",
    """  display:none;width:42px;height:42px;border:1px solid rgba(13,31,60,.24);
  align-items:center;justify-content:center;color:var(--navy);""")

# ---------------------------------------------------------------- mobile menu
rep("""  position:fixed;inset:var(--nav-h) 0 0 0;z-index:80;background:var(--navy-deep);""",
    """  position:fixed;inset:var(--nav-h) 0 0 0;z-index:80;background:var(--paper);""")
rep("""  color:#EFEADD;padding:16px 0;border-bottom:1px solid rgba(239,234,221,.12);""",
    """  color:var(--navy);padding:16px 0;border-bottom:1px solid var(--rule-soft);""")
rep(""".mobile-menu > a span{font-size:10.5px;letter-spacing:.16em;color:var(--brass-lt)}""",
    """.mobile-menu > a span{font-size:10.5px;letter-spacing:.16em;color:var(--brass-dk)}""")
rep(""".mobile-menu__members span{color:var(--brass-lt)!important}""",
    """.mobile-menu__members span{color:var(--brass-dk)!important}""")
rep("""  display:flex;align-items:center;gap:10px;width:100%;text-align:left;color:#EFEADD;
  border-bottom:1px solid rgba(239,234,221,.12);padding:16px 0;font-size:15.5px;font-weight:500;
}
.mobile-menu__family small{margin-left:auto;font-size:10.5px;letter-spacing:.02em;color:rgba(239,234,221,.55);font-weight:400}
.mobile-menu__family i{color:var(--brass-lt);font-style:normal}""",
    """  display:flex;align-items:center;gap:10px;width:100%;text-align:left;color:var(--navy);
  border-bottom:1px solid var(--rule-soft);padding:16px 0;font-size:15.5px;font-weight:500;
}
.mobile-menu__family small{margin-left:auto;font-size:10.5px;letter-spacing:.02em;color:var(--muted);font-weight:400}
.mobile-menu__family i{color:var(--brass-dk);font-style:normal}""")

# ---------------------------------------------------------------- hero
rep("""/* ---------- hero ---------- */
.hero{
  position:relative;isolation:isolate;
  min-height:100svh;display:flex;flex-direction:column;
  padding-top:var(--nav-h);
  background:var(--navy-deep);color:#F4F0E5;overflow:hidden;
}
.hero__media{position:absolute;inset:0;z-index:-2;margin:0;background:var(--navy-deep)}
.hero__media img{width:100%;height:100%;object-fit:cover;object-position:center 42%}
.hero__media::after{
  content:"";position:absolute;inset:0;
  background:
    linear-gradient(90deg,rgba(8,20,38,.95) 0%,rgba(8,20,38,.90) 36%,rgba(8,20,38,.62) 66%,rgba(8,20,38,.42) 100%),
    linear-gradient(180deg,rgba(8,20,38,.9) 0%,rgba(8,20,38,.25) 26%,rgba(8,20,38,.5) 74%,rgba(8,20,38,.96) 100%);
}
.hero::after{ /* fine film grain keeps the photograph from reading as a flat gradient */
  content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;opacity:.05;mix-blend-mode:overlay;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='.55'/%3E%3C/svg%3E");
}""",
    """/* ---------- hero ---------- */
.hero{
  position:relative;isolation:isolate;
  min-height:100svh;display:flex;flex-direction:column;
  padding-top:var(--nav-h);
  background:linear-gradient(180deg,#FCFAF5 0%,var(--paper) 58%,var(--paper-2) 100%);
  color:var(--navy);overflow:hidden;
}
/* warm light falling from the upper right — replaces the old night-city photograph */
.hero::before{
  content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;
  background:
    radial-gradient(52% 46% at 84% 16%,rgba(184,150,90,.13) 0%,rgba(184,150,90,0) 68%),
    radial-gradient(40% 34% at 12% 82%,rgba(13,31,60,.05) 0%,rgba(13,31,60,0) 70%);
}""")

rep("""  color:rgba(239,234,221,.74);text-transform:uppercase;font-weight:500;
}
.hero__kicker span{
  color:var(--brass-lt);letter-spacing:.22em;margin-right:14px;padding-right:14px;
  border-right:1px solid rgba(209,183,134,.45);font-weight:600;
}""",
    """  color:rgba(13,31,60,.68);text-transform:uppercase;font-weight:500;
}
.hero__kicker span{
  color:var(--brass-dk);letter-spacing:.22em;margin-right:14px;padding-right:14px;
  border-right:1px solid rgba(184,150,90,.5);font-weight:600;
}""")
rep("""  margin-top:clamp(20px,3vh,30px);color:#FCFAF3;
}
.hero h1 em{font-style:normal;color:var(--brass-lt)}""",
    """  margin-top:clamp(20px,3vh,30px);color:var(--navy);
}
.hero h1 em{font-style:normal;color:var(--brass-dk)}""")
rep("""  color:rgba(239,234,221,.8);font-size:clamp(14.5px,1.12vw,16.5px);line-height:1.85;""",
    """  color:var(--ink-2);font-size:clamp(14.5px,1.12vw,16.5px);line-height:1.85;""")
rep(""".hero__note{margin-top:clamp(16px,2.4vh,22px);font-size:11.5px;letter-spacing:.08em;color:rgba(232,226,212,.6)}""",
    """.hero__note{margin-top:clamp(16px,2.4vh,22px);font-size:11.5px;letter-spacing:.08em;color:var(--muted)}""")
rep(""".hero__figure{position:relative;width:100%;max-width:282px;justify-self:end;align-self:end}
.hero__figure img{
  width:100%;aspect-ratio:4/4.55;object-fit:cover;object-position:center 16%;
  border:1px solid rgba(232,226,212,.26);padding:7px;background:rgba(247,245,240,.03);
  filter:grayscale(1) contrast(1.08) brightness(.93);
}
.hero__figure::after{
  content:"";position:absolute;left:7px;right:7px;top:7px;aspect-ratio:4/4.55;pointer-events:none;
  background:linear-gradient(180deg,rgba(8,20,38,.30) 0%,rgba(8,20,38,.46) 55%,rgba(8,20,38,.62) 100%);
  mix-blend-mode:multiply;
}
.hero__figure figcaption{
  display:flex;flex-direction:column;gap:2px;margin-top:11px;padding-top:9px;
  border-top:1px solid rgba(232,226,212,.24);
}
.hero__figure figcaption b{font-family:var(--serif);font-size:13.5px;font-weight:600;color:#F7F3E8;letter-spacing:.02em}
.hero__figure figcaption span{font-size:10.5px;letter-spacing:.06em;color:rgba(232,226,212,.62);line-height:1.5}""",
    """.hero__figure{position:relative;width:100%;max-width:282px;justify-self:end;align-self:end}
.hero__figure::before{ /* offset brass hairline — the frame sits on paper, not on a photograph */
  content:"";position:absolute;inset:16px -14px -14px 16px;border:1px solid rgba(184,150,90,.45);
  pointer-events:none;z-index:-1;
}
.hero__figure img{
  width:100%;aspect-ratio:4/4.55;object-fit:cover;object-position:center 16%;
  border:1px solid var(--rule);padding:8px;background:var(--white);
  filter:saturate(.97) contrast(1.02);
  box-shadow:0 30px 60px -36px rgba(13,31,60,.42);
}
.hero__figure figcaption{
  display:flex;flex-direction:column;gap:2px;margin-top:11px;padding-top:9px;
  border-top:1px solid var(--rule);
}
.hero__figure figcaption b{font-family:var(--serif);font-size:13.5px;font-weight:600;color:var(--navy);letter-spacing:.02em}
.hero__figure figcaption span{font-size:10.5px;letter-spacing:.06em;color:var(--muted);line-height:1.5}""")

rep("""  border-top:1px solid rgba(232,226,212,.24);
  padding-top:clamp(16px,2.4vh,24px);padding-bottom:clamp(22px,3.4vh,34px);
}
.stat{padding-left:clamp(14px,2.2vw,28px);border-left:1px solid rgba(232,226,212,.16)}
.stat:first-child{padding-left:0;border-left:0}
.stat__label{font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;color:rgba(232,226,212,.58)}""",
    """  border-top:1px solid rgba(13,31,60,.14);
  padding-top:clamp(16px,2.4vh,24px);padding-bottom:clamp(22px,3.4vh,34px);
}
.stat{padding-left:clamp(14px,2.2vw,28px);border-left:1px solid rgba(13,31,60,.10)}
.stat:first-child{padding-left:0;border-left:0}
.stat__label{font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--muted)}""")
rep("""  color:#F8F4E9;margin-top:7px;letter-spacing:-.02em;
}
.stat__value small{font-family:var(--sans);font-size:11.5px;font-weight:400;letter-spacing:.04em;color:rgba(232,226,212,.66);margin-left:6px}""",
    """  color:var(--navy);margin-top:7px;letter-spacing:-.02em;
}
.stat__value small{font-family:var(--sans);font-size:11.5px;font-weight:400;letter-spacing:.04em;color:var(--muted);margin-left:6px}""")

# ---------------------------------------------------------------- section frames
rep(""".section--navy{background:var(--navy);color:#EFEADD}""",
    """.section--navy{background:var(--sand);color:var(--ink-2);border-top:1px solid var(--rule);border-bottom:1px solid var(--rule)}""")
rep(""".section--navy .section-head{border-top-color:var(--rule-light)}""",
    """.section--navy .section-head{border-top-color:#D8CEBB}""")
rep(""".section--navy .h2{color:#FAF7EF}
.section--navy .h2 em{color:var(--brass-lt)}
.section--navy .lead{color:rgba(238,233,223,.74)}""",
    """.section--navy .h2{color:var(--navy)}
.section--navy .h2 em{color:var(--brass-dk)}
.section--navy .lead{color:var(--ink-2)}""")

# ---------------------------------------------------------------- process
rep(""".process{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-top:1px solid var(--rule-light)}""",
    """.process{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-top:1px solid #D8CEBB}""")
rep("""  content:"0" counter(step);font-family:var(--serif);font-size:12px;color:var(--brass-lt);""",
    """  content:"0" counter(step);font-family:var(--serif);font-size:12px;color:var(--brass-dk);""")
rep(""".step h3{font-family:var(--serif);font-size:18px;font-weight:500;color:#FAF7EF;margin-bottom:12px;letter-spacing:-.02em}
.step p{font-size:13.2px;color:rgba(238,233,223,.7);line-height:1.85}
.step__out{margin-top:auto;padding-top:22px;font-size:11.5px;color:rgba(238,233,223,.62);border-top:1px solid var(--rule-light-soft);line-height:1.7}
.step__out b{color:#F3EDDD !important}""",
    """.step h3{font-family:var(--serif);font-size:18px;font-weight:500;color:var(--navy);margin-bottom:12px;letter-spacing:-.02em}
.step p{font-size:13.2px;color:var(--ink-2);line-height:1.85}
.step__out{margin-top:auto;padding-top:22px;font-size:11.5px;color:var(--muted);border-top:1px solid var(--rule-soft);line-height:1.7}
.step__out b{color:var(--navy) !important}""")
rep("""  display:flex;gap:14px;align-items:flex-start;font-size:12.8px;color:rgba(238,233,223,.66);line-height:1.85;
}
.process-note svg{width:17px;height:17px;flex:0 0 17px;color:var(--brass-lt);margin-top:3px}
.process-note b{color:#F7F3E8;font-weight:600}""",
    """  display:flex;gap:14px;align-items:flex-start;font-size:12.8px;color:var(--ink-2);line-height:1.85;
}
.process-note svg{width:17px;height:17px;flex:0 0 17px;color:var(--brass-dk);margin-top:3px}
.process-note b{color:var(--navy);font-weight:600}""")

# ---------------------------------------------------------------- modal
rep("""  padding:clamp(10px,3vw,32px);background:rgba(6,16,32,.72);""",
    """  padding:clamp(10px,3vw,32px);background:rgba(13,31,60,.5);""")
rep("""  background:var(--white);border-radius:2px;overflow:hidden;box-shadow:0 40px 90px -40px rgba(0,0,0,.6);""",
    """  background:var(--white);border-radius:2px;overflow:hidden;box-shadow:0 40px 90px -46px rgba(13,31,60,.55);""")
rep(""".modal__head{position:relative;background:var(--navy);color:#F7F3E8;padding:clamp(24px,3vw,34px) clamp(24px,3.6vw,44px)}""",
    """.modal__head{position:relative;background:var(--paper-2);color:var(--navy);padding:clamp(24px,3vw,34px) clamp(24px,3.6vw,44px)}""")
rep(""".modal__kicker{font-size:10.5px;letter-spacing:.2em;color:var(--brass-lt);text-transform:uppercase;font-weight:600}""",
    """.modal__kicker{font-size:10.5px;letter-spacing:.2em;color:var(--brass-dk);text-transform:uppercase;font-weight:600}""")
rep(""".modal__title{font-family:var(--serif);font-size:clamp(21px,2.5vw,28px);font-weight:500;margin-top:10px;color:#FCFAF4;letter-spacing:-.03em}
.modal__summary{margin-top:12px;font-size:13.5px;color:rgba(238,233,223,.72);max-width:62ch;line-height:1.8;padding-right:30px}""",
    """.modal__title{font-family:var(--serif);font-size:clamp(21px,2.5vw,28px);font-weight:500;margin-top:10px;color:var(--navy);letter-spacing:-.03em}
.modal__summary{margin-top:12px;font-size:13.5px;color:var(--ink-2);max-width:62ch;line-height:1.8;padding-right:30px}""")
rep("""  border:1px solid rgba(243,239,228,.28);display:grid;place-items:center;color:#F4EFE3;transition:background .2s,border-color .2s;
}
.modal__close:hover{background:rgba(243,239,228,.12);border-color:rgba(243,239,228,.6)}""",
    """  border:1px solid rgba(13,31,60,.22);display:grid;place-items:center;color:var(--navy);transition:background .2s,border-color .2s;
}
.modal__close:hover{background:rgba(13,31,60,.06);border-color:rgba(13,31,60,.5)}""")

# ---------------------------------------------------------------- lightbox
rep(""".lightbox{position:fixed;inset:0;z-index:130;display:flex;align-items:center;justify-content:center;padding:clamp(12px,3vw,40px);background:rgba(6,15,30,.95);""",
    """.lightbox{position:fixed;inset:0;z-index:130;display:flex;align-items:center;justify-content:center;padding:clamp(12px,3vw,40px);background:rgba(13,31,60,.94);""")

# ---------------------------------------------------------------- youtube more card
rep(""".yt-card__more{display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:14px;background:var(--navy);padding:clamp(22px,2.4vw,30px);color:#EFEADD}
.yt-card__more:hover{background:var(--navy-2)}
.yt-card__more h3{font-family:var(--serif);font-size:19px;font-weight:500;color:#FAF7EF;line-height:1.5}
.yt-card__more p{font-size:12.5px;color:rgba(238,233,223,.68);line-height:1.75}
.yt-card__more .link-arrow{color:var(--brass-lt);border-color:rgba(209,183,134,.5);font-size:12.5px;margin-top:4px}""",
    """.yt-card__more{display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:14px;background:var(--paper-2);padding:clamp(22px,2.4vw,30px);color:var(--ink-2)}
.yt-card__more:hover{background:#EDE6D8}
.yt-card__more h3{font-family:var(--serif);font-size:19px;font-weight:500;color:var(--navy);line-height:1.5}
.yt-card__more p{font-size:12.5px;color:var(--muted);line-height:1.75}
.yt-card__more .link-arrow{color:var(--brass-dk);border-color:rgba(122,95,50,.45);font-size:12.5px;margin-top:4px}""")

# ---------------------------------------------------------------- contact
rep(""".contact{position:relative;isolation:isolate;overflow:hidden;background:var(--navy-deep)}
.contact::before{
  content:"";position:absolute;inset:0;z-index:-2;
  background:url("../images/editorial/desk-portfolio.jpg") center 55%/cover no-repeat;
}
.contact::after{
  content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;
  background:linear-gradient(90deg,rgba(8,20,38,.97) 0%,rgba(8,20,38,.9) 48%,rgba(8,20,38,.74) 100%);
}""",
    """.contact{position:relative;isolation:isolate;overflow:hidden;background:var(--sand)}
.contact::before{ /* light paper texture, kept very faint so the section stays bright */
  content:"";position:absolute;inset:0;z-index:-2;opacity:.06;
  background:url("../images/editorial/desk-portfolio.jpg") center 55%/cover no-repeat;
}""")
rep(""".contact__cards{margin-top:clamp(28px,3.4vw,38px);border-top:1px solid var(--rule-light)}""",
    """.contact__cards{margin-top:clamp(28px,3.4vw,38px);border-top:1px solid #D8CEBB}""")
rep("""  display:flex;align-items:center;gap:18px;padding:18px 0;border-bottom:1px solid var(--rule-light-soft);""",
    """  display:flex;align-items:center;gap:18px;padding:18px 0;border-bottom:1px solid var(--rule-soft);""")
rep(""".ccard__icon{width:34px;height:34px;flex:0 0 34px;border:1px solid rgba(232,226,212,.26);display:grid;place-items:center;color:var(--brass-lt)}""",
    """.ccard__icon{width:34px;height:34px;flex:0 0 34px;border:1px solid var(--rule);display:grid;place-items:center;color:var(--brass-dk)}""")
rep(""".ccard__label{display:block;font-size:10px;letter-spacing:.2em;color:rgba(209,183,134,.9);text-transform:uppercase;font-weight:600}
.ccard__value{display:block;font-size:clamp(16px,1.7vw,19px);color:#FBF8F0;font-family:var(--serif);font-weight:500;margin-top:4px;line-height:1.5}
.ccard__value small{display:block;font-family:var(--sans);font-size:11.5px;font-weight:400;color:rgba(238,233,223,.6);margin-top:4px;letter-spacing:0}
.ccard:hover .ccard__value{color:#fff}""",
    """.ccard__label{display:block;font-size:10px;letter-spacing:.2em;color:var(--brass-dk);text-transform:uppercase;font-weight:600}
.ccard__value{display:block;font-size:clamp(16px,1.7vw,19px);color:var(--navy);font-family:var(--serif);font-weight:500;margin-top:4px;line-height:1.5}
.ccard__value small{display:block;font-family:var(--sans);font-size:11.5px;font-weight:400;color:var(--muted);margin-top:4px;letter-spacing:0}
.ccard:hover .ccard__value{color:var(--navy-3)}""")
rep(""".contact__side h3{font-family:var(--serif);font-size:clamp(18px,1.8vw,21px);font-weight:500;color:#FAF7EF;line-height:1.6}
.contact__side .small{color:rgba(238,233,223,.62);margin-top:12px}
.contact__ex{margin-top:20px;display:grid;gap:0;border-top:1px solid var(--rule-light-soft)}
.contact__ex p{
  font-family:var(--serif);font-size:13.5px;color:rgba(244,240,229,.86);line-height:1.8;
  padding:13px 0;border-bottom:1px solid var(--rule-light-soft);
}
.contact__ex p::before{content:"“";color:var(--brass-lt);margin-right:2px}
.contact__ex p::after{content:"”";color:var(--brass-lt);margin-left:2px}""",
    """.contact__side h3{font-family:var(--serif);font-size:clamp(18px,1.8vw,21px);font-weight:500;color:var(--navy);line-height:1.6}
.contact__side .small{color:var(--muted);margin-top:12px}
.contact__ex{margin-top:20px;display:grid;gap:0;border-top:1px solid var(--rule-soft)}
.contact__ex p{
  font-family:var(--serif);font-size:13.5px;color:var(--ink);line-height:1.8;
  padding:13px 0;border-bottom:1px solid var(--rule-soft);
}
.contact__ex p::before{content:"“";color:var(--brass-dk);margin-right:2px}
.contact__ex p::after{content:"”";color:var(--brass-dk);margin-left:2px}""")

# ---------------------------------------------------------------- footer
rep(""".site-footer{background:var(--navy-deep);color:rgba(232,226,212,.66);padding:clamp(46px,5vw,68px) 0 30px;font-size:13px;border-top:1px solid rgba(184,150,90,.28)}""",
    """.site-footer{background:var(--paper-2);color:var(--ink-2);padding:clamp(46px,5vw,68px) 0 30px;font-size:13px;border-top:1px solid rgba(184,150,90,.45)}""")
rep(""".footer__top{display:flex;flex-wrap:wrap;gap:36px;justify-content:space-between;align-items:flex-start;padding-bottom:30px;border-bottom:1px solid rgba(232,226,212,.12)}""",
    """.footer__top{display:flex;flex-wrap:wrap;gap:36px;justify-content:space-between;align-items:flex-start;padding-bottom:30px;border-bottom:1px solid var(--rule)}""")
rep(""".footer__brand p{font-size:12.5px;line-height:1.9;color:rgba(232,226,212,.55)}""",
    """.footer__brand p{font-size:12.5px;line-height:1.9;color:var(--muted)}""")
rep(""".footer__col h4{font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:var(--brass-lt);margin-bottom:14px;font-weight:600}
.footer__col a,.footer__col li{display:block;font-size:12.5px;color:rgba(232,226,212,.66);line-height:1.7;padding:3px 0;transition:color .2s}
.footer__col a:hover{color:#F7F3E8}""",
    """.footer__col h4{font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:var(--brass-dk);margin-bottom:14px;font-weight:600}
.footer__col a,.footer__col li{display:block;font-size:12.5px;color:var(--ink-2);line-height:1.7;padding:3px 0;transition:color .2s}
.footer__col a:hover{color:var(--brass-dk)}""")
rep(""".footer__bottom{padding-top:22px;display:flex;flex-wrap:wrap;gap:10px 24px;justify-content:space-between;font-size:11px;color:rgba(232,226,212,.4);line-height:1.8}""",
    """.footer__bottom{padding-top:22px;display:flex;flex-wrap:wrap;gap:10px 24px;justify-content:space-between;font-size:11px;color:var(--muted);line-height:1.8}""")
rep("""  margin:0 0 26px;padding:20px 0;border-bottom:1px solid rgba(232,226,212,.12);
}
.footer__family-kicker{font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:var(--brass-lt);font-weight:600}
.footer__family-text p+p{margin-top:6px;font-size:12.5px;color:rgba(232,226,212,.55);line-height:1.7;max-width:46ch}""",
    """  margin:0 0 26px;padding:20px 0;border-bottom:1px solid var(--rule);
}
.footer__family-kicker{font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:var(--brass-dk);font-weight:600}
.footer__family-text p+p{margin-top:6px;font-size:12.5px;color:var(--muted);line-height:1.7;max-width:46ch}""")
rep("""  border:1px solid rgba(232,226,212,.32);color:#F4F0E5;background:transparent;
  font-size:12.5px;font-weight:500;letter-spacing:.02em;white-space:nowrap;transition:border-color .2s,background .2s;
}
.family-btn:hover{border-color:var(--brass-lt);background:rgba(184,150,90,.12)}
.family-btn i{font-style:normal;color:var(--brass-lt);font-size:14px;line-height:1}""",
    """  border:1px solid rgba(13,31,60,.28);color:var(--navy);background:transparent;
  font-size:12.5px;font-weight:500;letter-spacing:.02em;white-space:nowrap;transition:border-color .2s,background .2s;
}
.family-btn:hover{border-color:var(--brass-dk);background:rgba(184,150,90,.12)}
.family-btn i{font-style:normal;color:var(--brass-dk);font-size:14px;line-height:1}""")

# ---------------------------------------------------------------- family modal
rep("""  padding:clamp(12px,3vw,32px);background:rgba(6,15,30,.76);""",
    """  padding:clamp(12px,3vw,32px);background:rgba(13,31,60,.5);""")
rep("""  background:var(--paper);border-radius:2px;overflow:hidden;box-shadow:0 50px 100px -50px rgba(0,0,0,.7);""",
    """  background:var(--paper);border-radius:2px;overflow:hidden;box-shadow:0 50px 100px -54px rgba(13,31,60,.6);""")
rep(""".family-modal__head{position:relative;background:var(--navy);color:#F7F3E8;padding:clamp(26px,3vw,36px) clamp(22px,3.4vw,44px)}""",
    """.family-modal__head{position:relative;background:var(--paper-2);color:var(--navy);padding:clamp(26px,3vw,36px) clamp(22px,3.4vw,44px)}""")
rep(""".family-modal__kicker{font-size:10px;letter-spacing:.22em;color:var(--brass-lt);text-transform:uppercase;font-weight:600}
.family-modal__title{font-family:var(--serif);font-size:clamp(22px,2.6vw,30px);font-weight:500;margin-top:10px;color:#FCFAF4;letter-spacing:-.02em}
.family-modal__lead{margin-top:12px;font-size:13px;color:rgba(238,233,223,.74);max-width:56ch;line-height:1.8;padding-right:36px}""",
    """.family-modal__kicker{font-size:10px;letter-spacing:.22em;color:var(--brass-dk);text-transform:uppercase;font-weight:600}
.family-modal__title{font-family:var(--serif);font-size:clamp(22px,2.6vw,30px);font-weight:500;margin-top:10px;color:var(--navy);letter-spacing:-.02em}
.family-modal__lead{margin-top:12px;font-size:13px;color:var(--ink-2);max-width:56ch;line-height:1.8;padding-right:36px}""")

# ---------------------------------------------------------------- vmodal
rep("""  padding:clamp(10px,2.4vw,28px);background:rgba(6,15,30,.88);""",
    """  padding:clamp(10px,2.4vw,28px);background:rgba(13,31,60,.66);""")
rep("""  background:var(--navy);color:#F7F3E8;border-bottom:1px solid rgba(184,150,90,.4);
}
.vmodal__kicker{font-size:9.5px;letter-spacing:.2em;color:var(--brass-lt);text-transform:uppercase;font-weight:600;white-space:nowrap}
.vmodal__title{font-family:var(--serif);font-size:clamp(12.5px,1.4vw,15px);color:#FCFAF4;letter-spacing:-.01em;line-height:1.45;margin-right:auto}
.vmodal__close{
  display:grid;place-items:center;width:32px;height:32px;flex:0 0 32px;
  border:1px solid rgba(243,239,228,.28);color:#F7F3E8;transition:background .2s,border-color .2s;
}
.vmodal__close:hover{background:rgba(243,239,228,.14);border-color:rgba(243,239,228,.6)}""",
    """  background:var(--paper-2);color:var(--navy);border-bottom:1px solid rgba(184,150,90,.4);
}
.vmodal__kicker{font-size:9.5px;letter-spacing:.2em;color:var(--brass-dk);text-transform:uppercase;font-weight:600;white-space:nowrap}
.vmodal__title{font-family:var(--serif);font-size:clamp(12.5px,1.4vw,15px);color:var(--navy);letter-spacing:-.01em;line-height:1.45;margin-right:auto}
.vmodal__close{
  display:grid;place-items:center;width:32px;height:32px;flex:0 0 32px;
  border:1px solid rgba(13,31,60,.22);color:var(--navy);transition:background .2s,border-color .2s;
}
.vmodal__close:hover{background:rgba(13,31,60,.06);border-color:rgba(13,31,60,.5)}""")
rep(""".vmodal__body{display:flex;justify-content:center;padding:var(--vpad);background:#07111F;overflow-y:auto;overscroll-behavior:contain}""",
    """.vmodal__body{display:flex;justify-content:center;padding:var(--vpad);background:var(--sand);overflow-y:auto;overscroll-behavior:contain}""")

# ---------------------------------------------------------------- page hero
rep(""".page-hero{
  background:var(--navy);color:#F7F3E8;
  padding:calc(var(--nav-h) + clamp(48px,7vh,88px)) 0 clamp(44px,6vw,72px);
  position:relative;overflow:hidden;border-bottom:1px solid rgba(184,150,90,.3);
}
.page-hero::before{
  content:"";position:absolute;inset:0;pointer-events:none;
  background:linear-gradient(180deg,rgba(255,255,255,.03),transparent 40%);
}""",
    """.page-hero{
  background:linear-gradient(180deg,#FBF9F4 0%,var(--paper-2) 100%);
  color:var(--navy);
  padding:calc(var(--nav-h) + clamp(48px,7vh,88px)) 0 clamp(44px,6vw,72px);
  position:relative;overflow:hidden;border-bottom:1px solid rgba(184,150,90,.35);
}
.page-hero::before{
  content:"";position:absolute;inset:0;pointer-events:none;
  background:radial-gradient(46% 60% at 88% 6%,rgba(184,150,90,.12) 0%,rgba(184,150,90,0) 70%);
}""")
rep(""".page-hero h1{font-family:var(--serif);font-size:clamp(30px,3.9vw,48px);font-weight:500;margin-top:20px;line-height:1.4;letter-spacing:-.045em;color:#FCFAF3}
.page-hero p{margin-top:20px;color:rgba(238,233,223,.76);max-width:60ch;font-size:15px;line-height:1.9}
.breadcrumb{display:flex;gap:9px;align-items:center;font-size:11px;color:rgba(209,183,134,.85);letter-spacing:.06em}
.breadcrumb a:hover{color:var(--brass-lt)}
.breadcrumb span{opacity:.45}""",
    """.page-hero h1{font-family:var(--serif);font-size:clamp(30px,3.9vw,48px);font-weight:500;margin-top:20px;line-height:1.4;letter-spacing:-.045em;color:var(--navy)}
.page-hero p{margin-top:20px;color:var(--ink-2);max-width:60ch;font-size:15px;line-height:1.9}
.breadcrumb{display:flex;gap:9px;align-items:center;font-size:11px;color:var(--brass-dk);letter-spacing:.06em}
.breadcrumb a:hover{color:var(--navy)}
.breadcrumb span{opacity:.55}""")
rep("""  border:1px solid rgba(184,150,90,.5);font-size:10px;letter-spacing:.2em;text-transform:uppercase;
  font-weight:600;color:var(--brass-lt);max-width:none;
}""",
    """  border:1px solid rgba(184,150,90,.55);font-size:10px;letter-spacing:.2em;text-transform:uppercase;
  font-weight:600;color:var(--brass-dk);max-width:none;
}""")

# ---------------------------------------------------------------- cta band
rep(""".cta-band{
  background:var(--navy);color:#F3EEE2;padding:clamp(28px,4vw,48px);
  display:flex;flex-wrap:wrap;gap:22px;align-items:center;justify-content:space-between;
  margin-top:clamp(38px,5vw,60px);border-top:2px solid var(--brass);
}
.cta-band h2{font-family:var(--serif);font-size:clamp(20px,2.2vw,27px);font-weight:500;line-height:1.5;letter-spacing:-.03em}
.cta-band p{font-size:12.8px;color:rgba(238,233,223,.7);margin-top:10px;line-height:1.8}""",
    """.cta-band{
  background:var(--sand);color:var(--ink-2);padding:clamp(28px,4vw,48px);
  display:flex;flex-wrap:wrap;gap:22px;align-items:center;justify-content:space-between;
  margin-top:clamp(38px,5vw,60px);border-top:2px solid var(--brass);
}
.cta-band h2{font-family:var(--serif);font-size:clamp(20px,2.2vw,27px);font-weight:500;line-height:1.5;letter-spacing:-.03em;color:var(--navy)}
.cta-band p{font-size:12.8px;color:var(--ink-2);margin-top:10px;line-height:1.8}""")

# ---------------------------------------------------------------- pwa card
rep("""  background:var(--paper);color:var(--ink);
  border:1px solid var(--rule);border-radius:3px;
  padding:22px 22px 20px;
  box-shadow:0 24px 50px -30px rgba(8,20,38,.55);""",
    """  background:var(--white);color:var(--ink);
  border:1px solid #D9CFBC;border-radius:3px;
  padding:22px 22px 20px;
  box-shadow:0 1px 0 rgba(255,255,255,.9) inset,0 0 0 1px rgba(13,31,60,.03),0 26px 54px -30px rgba(13,31,60,.38);""")

# ---------------------------------------------------------------- rules on paper for prose/misc
rep(""".prose .note{margin-top:22px;padding:16px 20px;border-left:1px solid var(--brass);background:rgba(255,255,255,.6);font-size:12.8px;color:var(--ink-2);line-height:1.85}""",
    """.prose .note{margin-top:22px;padding:16px 20px;border-left:1px solid var(--brass);background:var(--white);font-size:12.8px;color:var(--ink-2);line-height:1.85}""")
rep(""".books__figure img{width:100%;border:1px solid var(--rule);background:#171717}""",
    """.books__figure img{width:100%;border:1px solid var(--rule);background:var(--paper-2)}""")

# ---------------------------------------------------------------- apply
missing = []
for old, new in PAIRS:
    if old not in src:
        missing.append(old.splitlines()[0][:90])
        continue
    src = src.replace(old, new, 1)

if missing:
    print("MISSING (%d):" % len(missing))
    for m in missing:
        print("  -", m)
    sys.exit(1)

io.open(PATH, "w", encoding="utf-8").write(src)
print("style.css updated:", len(PAIRS), "replacements")

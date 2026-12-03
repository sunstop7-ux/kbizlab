#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
KbizLab PWA 아이콘 생성 — 에디토리얼 네이비(#0D1F3C) + 브라스(#B8965A) 모노그램.
사용법: python3 scripts/make_pwa_icons.py
출력: assets/icons/icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png
"""
import os
from PIL import Image, ImageDraw, ImageFont

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(BASE, "assets", "icons")
os.makedirs(OUT, exist_ok=True)

NAVY = (13, 31, 60, 255)         # --navy  #0D1F3C
BRASS = (184, 150, 90, 255)      # --brass #B8965A
BRASS_SOFT = (184, 150, 90, 92)  # 헤어라인 프레임

SERIF = "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf"
if not os.path.exists(SERIF):
    for cand in (
        "/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc",
        "/usr/share/fonts/truetype/noto/NotoSerifCJK-Regular.ttc",
    ):
        if os.path.exists(cand):
            SERIF = cand
            break


def draw_icon(size, maskable=False, frame=True, letter_ratio=0.56, rule=True):
    """size: 출력 픽셀. 마스커블은 안전영역(중앙 80%) 안에만 내용을 둔다."""
    S = size * 4  # 4배 슈퍼샘플링
    img = Image.new("RGBA", (S, S), NAVY)
    d = ImageDraw.Draw(img)

    # 헤어라인 프레임 — 인쇄물의 테두리처럼 1px 선
    if frame and not maskable:
        inset = int(S * 0.085)
        w = max(1, int(round(S / 512 * 1.6)))
        d.rectangle([inset, inset, S - inset - 1, S - inset - 1], outline=BRASS_SOFT, width=w)

    # 모노그램 K — 세리프
    target_h = S * (0.38 if maskable else letter_ratio * 0.86)
    font = ImageFont.truetype(SERIF, int(target_h * 4.2))
    box = d.textbbox((0, 0), "K", font=font)
    tw, th = box[2] - box[0], box[3] - box[1]
    # 크기 미세조정: 목표 높이에 맞춰 폰트 크기 재계산
    if th > 0:
        font = ImageFont.truetype(SERIF, int(font.size * (target_h / th)))
        box = d.textbbox((0, 0), "K", font=font)
        tw, th = box[2] - box[0], box[3] - box[1]
    rw = int(S * 0.10)
    gap = S * 0.075
    rule_h = max(1, int(S / 512 * 1.6))
    group_h = th + (gap + rule_h if rule and not maskable else 0)
    x = (S - tw) / 2 - box[0]
    y = (S - group_h) / 2 - box[1]
    d.text((x, y), "K", font=font, fill=BRASS)

    # K 아래 짧은 헤어라인 — 에디토리얼 리듬
    if rule and not maskable:
        ry = int(y + box[1] + th + gap)
        rx = (S - rw) // 2
        d.rectangle([rx, ry, rx + rw, ry + rule_h], fill=BRASS_SOFT)

    return img.resize((size, size), Image.LANCZOS)


def save(img, name):
    path = os.path.join(OUT, name)
    img.convert("RGB").save(path, "PNG", optimize=True)
    print(name, img.size, os.path.getsize(path), "bytes")


save(draw_icon(192), "icon-192.png")
save(draw_icon(512), "icon-512.png")
save(draw_icon(512, maskable=True, frame=False, rule=False), "icon-maskable-512.png")
save(draw_icon(180), "apple-touch-icon.png")

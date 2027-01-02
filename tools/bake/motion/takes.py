"""Danh sách đoạn dùng trong game. python -I takes.py <thư mục .bvh> <ra motion.bin>"""
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from bake import cycle, shot, act, write; from water import swim, tread
D = sys.argv[1]; f = lambda n: f'{D}/{n}.bvh'
C = [
    # một chu kỳ hai bước, bắt đầu lúc gót trái chạm đất
    cycle(f('08_01'), 'di'), cycle(f('16_36'), 'buoc'), cycle(f('16_46'), 'chay'), cycle(f('35_02'), 'di_mo'), cycle(f('07_04'), 'di_gia'), cycle(f('08_03'), 'di_nhanh'), cycle(f('16_22'), 'di_khoan'), cycle(f('35_21'), 'buoc2'), cycle(f('09_06'), 'chay2'),
    # đứng chờ: thở, dồn chân, lặp vòng
    shot(f('137_41'), 'cho', 2.8, 9.2, 15, loop=1, over=0.8, level=True), shot(f('40_10'), 'cho2', 0.3, 5.0, 15, loop=1, over=0.8, level=True), shot(f('137_41'), 'cho3', 34.2, 37.6, 15, loop=1, over=0.7, level=True), shot(f('137_28'), 'cho4', 28.8, 30.4, 15, loop=1, over=0.6, level=True),
    # khuỵu gối lấy đồ ở khay thấp; khom người nhặt dưới đất. Mốc: lúc tay tới món đồ
    shot(f('26_09'), 'cui', 0.60, 3.40, 30, marks=[1.52]), shot(f('137_27'), 'nhat', 5.05, 7.10, 30, marks=[0.98]),
    # bơi ếch, đứng nước: dựng theo động học (đoạn ghi bơi của CMU tập trên giá đỡ, tay không duỗi hết)
    swim('boi'), tread('dung_nuoc'),
    # hành động: nhảy co gối qua vật cản, lao người lộn nhào, chạy chui thấp, phanh gấp, bật xa, ngã trượt ngửa, leo thang
    act(f('127_25'), 'vot', 0.22, 1.42), act(f('127_23'), 'nhao', 0.20, 1.92), act(f('127_29'), 'chui', 0.22, 1.32), act(f('127_05'), 'phanh', 0.12, 1.85), act(f('49_04'), 'vut', 1.05, 2.00), act(f('90_18'), 'nga', 0.43, 1.42, face=0), act(f('13_33'), 'leo', 1.70, 5.90, 30, face=0, rise=True),
    # hai người giằng co: kéo đi, ghì lại; đấm; ngồi thụp né
    act(f('18_03'), 'keo', 0.55, 4.45, 30, face=0), act(f('19_03'), 'ghi', 0.55, 4.45, 30, face=0), act(f('143_23'), 'dam', 4.66, 5.36, face=0), act(f('139_09'), 'ne', 1.75, 3.55, face=0),
]
write(sys.argv[2], C)

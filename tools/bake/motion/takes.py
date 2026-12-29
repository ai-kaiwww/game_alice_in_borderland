"""Danh sách đoạn dùng trong game. python -I takes.py <thư mục .bvh> <ra motion.bin>"""
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from bake import cycle, shot, write; from water import swim, tread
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
]
write(sys.argv[2], C)

exec(open('splice.py').read().split("R=[]")[0])
for b in T[4:17]: print('90.17 -> %.2f  %.3f / 81.75-> %.3f'%(b,(sim(90.17-2*bar,b-2*bar,2*bar)+sim(90.17,b,bar))/2 if b>2*bar else 0,(sim(81.75-2*bar,b-2*bar,2*bar)+sim(81.75,b,bar))/2))

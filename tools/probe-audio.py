"""分析合成音效：python tools/probe-audio.py <資料夾>  讀 .f32（單聲道）→ 頻譜重心、低頻比例、衰減時間，並畫頻譜圖"""
import sys, glob, os, numpy as np
from PIL import Image
d=sys.argv[1]; ims=[]
for f in sorted(glob.glob(d+'/*.f32')):
    x=np.fromfile(f,np.float32); n=1024; w=np.hanning(n); h=256
    S=np.abs(np.array([np.fft.rfft(w*x[i:i+n]) for i in range(0,max(1,len(x)-n),h)])).T+1e-6
    P=(S**2).sum(1); fr=np.fft.rfftfreq(n,1/44100); e=np.convolve(x**2,np.ones(441)/441,'same'); pk=e.max(); t20=np.argmax(e[::1][np.argmax(e):]<pk*.01)/44100
    tone=P.max()/P.sum()
    print(f"{os.path.basename(f)[:-4]:10s} {len(x)/44100:4.2f}s 重心{(P*fr).sum()/P.sum():6.0f}Hz 低頻<200:{P[fr<200].sum()/P.sum()*100:3.0f}% 高頻>4k:{P[fr>4000].sum()/P.sum()*100:3.0f}% 單音集中{tone*100:3.0f}% -20dB:{t20*1000:4.0f}ms")
    lf=np.geomspace(40,18000,150); L=20*np.log10(np.array([np.interp(lf,fr,S[:,j]) for j in range(S.shape[1])]).T[::-1]); L=np.clip((L-L.max()+70)/70,0,1)*255
    im=Image.fromarray(L.astype('uint8')).resize((230,150)); ims.append(im)
c=6; W=Image.new('L',(236*c,156*((len(ims)+c-1)//c)));
for i,m in enumerate(ims): W.paste(m,(i%c*236,i//c*156))
W.save(d+'/spec.png')

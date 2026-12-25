"""Questions that sound like questions (Dec 24, Chris: "you can't tell when it's asking a question or commenting… it's so
monotoned"). Kokoro lets every sentence fall at the end, questions too, so a question's last half second is re-pitched here:
the fall is flattened and turned into a rise of a few semitones, with the length and the voice kept (TD-PSOLA: the voice's own
pitch periods, re-spaced). Pure numpy, no model, no account."""
import numpy as np
def f0track(x, sr, hop=0.005, fmin=70, fmax=400):
    fr=int(sr*0.03); h=int(sr*hop); n=max(1,(len(x)-fr)//h); out=np.full(n,np.nan); rms=np.sqrt(np.mean(x**2))+1e-9
    lo=int(sr/fmax); hi=int(sr/fmin)
    for i in range(n):
        w=x[i*h:i*h+fr]
        if np.sqrt(np.mean(w**2))<0.15*rms: continue
        w=w-w.mean(); ac=np.correlate(w,w,'full')[fr-1:]
        if ac[0]<=0: continue
        j=lo+np.argmax(ac[lo:hi])
        if ac[j]>0.4*ac[0]: out[i]=sr/j
    return out,h
def lift_tail(x, sr, semis=4.0, tail=0.45, flatten=True):
    """raise the pitch of the last voiced `tail` seconds by up to `semis`, ramping in, same length (TD-PSOLA)"""
    f,h=f0track(x,sr); v=np.where(~np.isnan(f))[0]
    if len(v)<10: return x
    end=(v[-1]+1)*h+int(0.015*sr); st=max(0,end-int(tail*sr)); seg=x[st:end].astype(np.float64)
    fs=f[st//h:end//h+1]; idx=np.arange(len(fs)); ok=~np.isnan(fs)
    if ok.sum()<4: return x
    fs=np.interp(idx,idx[ok],fs[ok])
    P=lambda t: sr/fs[min(len(fs)-1,max(0,int(t//h)))]
    # analysis marks at waveform peaks one period apart
    am=[]; t=int(P(0))
    while t<len(seg)-1:
        p=int(P(t)); a=max(0,t-p//3); b=min(len(seg),t+p//3)
        if b<=a: break
        m=a+int(np.argmax(seg[a:b])); am.append(m); t=m+max(20,p)
    am=np.array(am)
    f_ref=float(np.median(fs[:max(3,len(fs)//4)]))
    if len(am)<4: return x
    y=np.zeros(len(seg)); wsum=np.zeros(len(seg)); ts=float(am[0]); L=len(seg)
    while ts<L:
        r=ts/L; k=int(np.argmin(np.abs(am-ts))); c=am[k]; p=int(P(c))
        if flatten: fac=min(1.9,max(0.75,f_ref*2**(semis*r**1.3/12)/(sr/p)))
        else: fac=2**(semis*min(1,r*1.6)**1.5/12)
        a=max(0,c-p); b=min(L,c+p); w=np.hanning(b-a+2)[1:-1]
        o=int(round(ts))-(c-a); s0=max(0,o); s1=min(L,o+(b-a))
        if s1>s0:
            y[s0:s1]+=seg[a+(s0-o):a+(s1-o)]*w[(s0-o):(s1-o)]; wsum[s0:s1]+=w[(s0-o):(s1-o)]
        ts+=p/fac
    y=np.where(wsum>0.1,y/np.maximum(wsum,1e-6)*1.0,seg)
    # match level, splice with crossfade
    g=np.sqrt(np.mean(seg**2))/(np.sqrt(np.mean(y**2))+1e-9); y*=g
    xf=min(int(0.02*sr),len(seg)//4); ramp=np.linspace(0,1,xf)
    out=x.astype(np.float64).copy(); y[:xf]=seg[:xf]*(1-ramp)+y[:xf]*ramp
    out[st:end]=y
    return out.astype(np.float32)

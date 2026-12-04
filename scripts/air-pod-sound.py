"""Deterministically synthesize Aurora's electric taxi; no sampled audio."""
import math, sys, wave
from array import array
def render(path,variant='passing'):
 rate=24000; tmax={'passing':5.4,'flight':11.5,'arrival':2.5}[variant]; phase=0; out=array('h')
 def smooth(x):
  x=max(0,min(1,x)); return x*x*(3-2*x)
 for i in range(round(tmax*rate)):
  t=i/rate; u=t/tmax
  swell=math.sin(math.pi*u)**2
  hz=154+25*math.sin(math.pi*u)-22*u
  if variant=='flight':
   swell=.84*smooth(t/.55)*smooth((tmax-t)/1.25)
   hz=167+4.5*math.sin(math.tau*u)-6*u
  if variant=='arrival':
   swell=smooth(t/.18)*(1-smooth(u*.96+.04))
   hz=162-63*smooth(u)
  phase+=math.tau*hz/rate
  rotor=math.sin(phase)*.12+math.sin(phase*1.51+.26*math.sin(t*4))*.067+math.sin(phase*2.97)*.023
  air=(math.sin(phase*3.76+.4*math.sin(t*11.2))+math.sin(phase*4.29+.28*math.sin(t*6.2)))*.011
  body=math.sin(phase*.51)*.036
  s=swell*(rotor*(.91+.09*math.sin(t*math.tau*6))+body+air)
  out.append(round(s*32767))
 if sys.byteorder!='little':out.byteswap()
 with wave.open(path,'wb') as f:
  f.setnchannels(1);f.setsampwidth(2);f.setframerate(rate);f.writeframes(out.tobytes())
if __name__=='__main__':render(sys.argv[1],sys.argv[2] if len(sys.argv)>2 else 'passing')

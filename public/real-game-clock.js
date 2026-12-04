// The save's minute is the clock. Calendar/time-zone changes never enter it.
export const GAME_SAVE_KEY='neon-horizon-life-real-v2';
export const REAL_GAME_MINUTES_PER_SECOND=1/60;
export const SESSION_START_MINUTE=10*60;
export const SESSION_GAP_LIMIT_SECONDS=5;

export function activeFrameElapsed(elapsed,{active=true,gapLimit=SESSION_GAP_LIMIT_SECONDS}={}){
 return active&&Number.isFinite(elapsed)&&elapsed>0&&elapsed<=gapLimit?elapsed:0;
}

export function advanceSessionGame(life,elapsed,{active=true}={}){
 if(!activeFrameElapsed(elapsed,{active:active&&!life.paused}))return 0;
 const before=life.minute;
 life.advance(elapsed);
 return life.minute-before;
}

export function sessionClockView(minute,paused=false){
 const total=Number.isFinite(minute)?Math.max(0,Math.floor(minute+1e-7)):SESSION_START_MINUTE;
 const day=Math.floor(total/1440)+1,hour=Math.floor(total%1440/60),m=total%60;
 const time=(hour%12||12)+':'+String(m).padStart(2,'0');
 const period=hour<12?'AM':'PM';
 return {day,time,period,paused:!!paused,label:`Jour ${day} · ${time} ${period}${paused?' · Pause':''}`};
}

#pragma once
#include "core.hpp"
namespace t3a {
inline constexpr float left=240,right=1360,top=215,bottom=685,mouthTop=380,mouthBottom=520,depth=34,ballRadius=9,playerRadius=15;
inline constexpr double stepSeconds=1.0/240.0;
inline Vec operator+(Vec a,Vec b){return {a.x+b.x,a.y+b.y};}
inline Vec operator-(Vec a,Vec b){return {a.x-b.x,a.y-b.y};}
inline Vec operator*(Vec a,float k){return {a.x*k,a.y*k};}
inline float dot(Vec a,Vec b){return a.x*b.x+a.y*b.y;}
inline float length(Vec a){return std::hypot(a.x,a.y);}
inline Vec unit(Vec a,Vec fallback={1,0}){float n=length(a);return n>.0001f?a*(1/n):fallback;}
struct Match {
 Vec player{650,450},playerVelocity{},ball{800,450},velocity{},facing{1,0};
 int red=0,blue=0,goalSide=0;
 double time=0,goalAge=0,accumulator=0;
 float impactY=450,impactPower=0;
 bool paused=false,kickPending=false;
 void kickoff(){player={650,450};ball={800,450};velocity=playerVelocity={};facing={1,0};goalSide=0;goalAge=0;kickPending=false;}
 void reset(){*this=Match{};}
 void kick(){if(!paused&&!goalSide)kickPending=true;}
 void tick(Keys keys){
  constexpr float dt=static_cast<float>(stepSeconds);
  if(paused){kickPending=false;return;}
  if(goalSide){
   goalAge+=stepSeconds;
   ball=ball+velocity*dt;
   float lo=goalSide>0?right+ballRadius:left-depth+ballRadius;
   float hi=goalSide>0?right+depth-ballRadius:left-ballRadius;
   if(ball.x<lo||ball.x>hi){ball.x=std::clamp(ball.x,lo,hi);velocity.x*=-.22f;}
   if(ball.y<mouthTop+ballRadius||ball.y>mouthBottom-ballRadius){ball.y=std::clamp(ball.y,mouthTop+ballRadius,mouthBottom-ballRadius);velocity.y*=-.22f;}
   velocity=velocity*std::exp(-7.f*dt);
   if(goalAge>=1.8)kickoff();
   return;
  }
  time+=stepSeconds;
  Vec move{float(keys.right)-float(keys.left),float(keys.down)-float(keys.up)};
  if(length(move)>0){move=unit(move);facing=move;}
  Vec target=move*320;
  playerVelocity=playerVelocity+(target-playerVelocity)*(1-std::exp(-28.f*dt));
  player=player+playerVelocity*dt;
  player.x=std::clamp(player.x,left+playerRadius,right-playerRadius);
  player.y=std::clamp(player.y,top+playerRadius,bottom-playerRadius);
  Vec delta=ball-player;float dist=length(delta);Vec normal=unit(delta,facing);
  if(kickPending&&dist<=playerRadius+ballRadius+10)velocity=normal*760+playerVelocity*.3f;
  kickPending=false;
  if(dist<playerRadius+ballRadius){
   ball=player+normal*(playerRadius+ballRadius+.02f);
   float incoming=dot(playerVelocity-velocity,normal);
   if(incoming>0)velocity=velocity+normal*(incoming*1.18f);
  }
  if(length(velocity)>950)velocity=unit(velocity)*950;
  ball=ball+velocity*dt;
  velocity=velocity*std::exp(-.75f*dt);
  if(ball.y<top+ballRadius||ball.y>bottom-ballRadius){ball.y=std::clamp(ball.y,top+ballRadius,bottom-ballRadius);velocity.y*=-.72f;}
  // Posts remain solid, including at the corners of the goal opening.
  for(float x:{left,right})for(float y:{mouthTop,mouthBottom}){
   Vec post{x,y},d=ball-post;float n=length(d);
   if(n<ballRadius+4){Vec dir=unit(d,{x==left?1.f:-1.f,0});ball=post+dir*(ballRadius+4+.02f);
    float approach=dot(velocity,dir);if(approach<0)velocity=velocity-dir*(1.75f*approach);}
  }
  bool inMouth=ball.y>=mouthTop+ballRadius&&ball.y<=mouthBottom-ballRadius;
  if(!inMouth){
   if(ball.x<left+ballRadius){ball.x=left+ballRadius;velocity.x=std::abs(velocity.x)*.72f;}
   if(ball.x>right-ballRadius){ball.x=right-ballRadius;velocity.x=-std::abs(velocity.x)*.72f;}
  }else if(ball.x<=left-ballRadius||ball.x>=right+ballRadius){
   goalSide=ball.x>800?1:-1; if(goalSide>0)++red;else ++blue;
   goalAge=0;impactY=ball.y;impactPower=std::clamp(length(velocity)/700.f,.2f,1.f);
   ball.x=goalSide>0?right+ballRadius:left-ballRadius;velocity=velocity*.55f;
  }
 }
 void advance(Keys keys,double seconds){
  if(paused){accumulator=0;kickPending=false;return;}
  accumulator+=std::clamp(seconds,0.0,.05);
  while(accumulator>=stepSeconds){tick(keys);accumulator-=stepSeconds;}
 }
};
}

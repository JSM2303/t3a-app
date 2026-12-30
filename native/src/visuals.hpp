#pragma once
#include "progress.hpp"
#include <string>
namespace t3a {
inline void rounded(Mesh& m,float x,float y,float w,float h,float r,Color c){
 r=std::min({r,w*.5f,h*.5f});m.rect(x+r,y,w-2*r,h,c);m.rect(x,y+r,r,h-2*r,c);m.rect(x+w-r,y+r,r,h-2*r,c);
 for(int i=0;i<4;i++){float cx=(i==0||i==3)?x+w-r:x+r,cy=i<2?y+h-r:y+r;
  for(int j=0;j<12;j++){float a=(i+j/12.f)*std::numbers::pi_v<float>*.5f,b=(i+(j+1)/12.f)*std::numbers::pi_v<float>*.5f;m.tri({cx,cy},{cx+r*std::cos(a),cy+r*std::sin(a)},{cx+r*std::cos(b),cy+r*std::sin(b)},c);}}
}
// Equal-distance points along rounded seating rows.
inline Vec perimeter(float x,float y,float w,float h,float r,float s){
 float a=w-2*r,b=h-2*r,q=r*std::numbers::pi_v<float>*.5f;
 s=std::fmod(s,2*a+2*b+4*q);
 if(s<a)return {x+r+s,y};
 s-=a;
 if(s<q){float t=s/r-std::numbers::pi_v<float>*.5f;return {x+w-r+r*std::cos(t),y+r+r*std::sin(t)};}s-=q;
 if(s<b)return {x+w,y+r+s};
 s-=b;
 if(s<q){float t=s/r;return {x+w-r+r*std::cos(t),y+h-r+r*std::sin(t)};}s-=q;
 if(s<a)return {x+w-r-s,y+h};
 s-=a;
 if(s<q){float t=s/r+std::numbers::pi_v<float>*.5f;return {x+r+r*std::cos(t),y+h-r+r*std::sin(t)};}s-=q;
 if(s<b)return {x,y+h-r-s};
 s-=b;
 float t=s/r+std::numbers::pi_v<float>;return {x+r+r*std::cos(t),y+r+r*std::sin(t)};
}
struct Fan {float x,y,r,g,b,phase;};
static_assert(sizeof(Fan)==6*sizeof(float));
inline std::vector<Fan> fans(int theme=0,int density=2){
 constexpr unsigned palettes[4][4]={{0x8f263d,0xd04d5b,0x294e7e,0x6497c9},{0x74253b,0xb34252,0xb5a38a,0xf2e0bb},{0x20634a,0x499c73,0xaab8b0,0xf2f4ed},{0x573a86,0x9369c3,0xa77a28,0xe7c56d}};
 auto& palette=palettes[std::clamp(theme,0,3)];
 std::vector<Fan> result;
 for(int row=0;row<10;row++){
  float d=row*10.3f,x=76+d,y=88+d,w=1448-2*d,h=724-2*d,r=99-d*.65f;
  float total=2*(w-2*r)+2*(h-2*r)+2*std::numbers::pi_v<float>*r;
  constexpr int n=340;
  for(int j=0;j<n;j++){
   if(j%34<2||(density==0&&j%3!=0)||(density==1&&j%2!=0))continue;
   Vec p=perimeter(x,y,w,h,r,j*total/n);
   unsigned hash=(static_cast<unsigned>(j+17)*7919u+static_cast<unsigned>(row+5)*104729u);
   hash=(hash^(hash>>13))*1274126177u;unsigned k=hash%13;
   Color c=rgb(k<2?0xeee7da:k<4?0x56616e:palette[(p.x<800?0:2)+(k<7?0:1)]);
   result.push_back({p.x,p.y,c.r,c.g,c.b,float(hash%628)/100.f});
  }
 }
 return result;
}
inline Mesh city(){
 Mesh m;m.rect(-500,-350,2600,1600,rgb(0x343b40));
 // Urban blocks and asphalt beyond the T3A arena. No large empty green regions.
 for(int i=0;i<15;i++){
  float x=-420+i*174.f;
  for(float y:{-270.f,960.f}){
   m.rect(x,y,154,104,rgb(0x525b60));m.rect(x+6,y+6,142,92,rgb(0x747b7c));
   m.rect(x+15,y+12,124,76,rgb(0x404951));m.rect(x+20,y+17,114,66,rgb(i%3==0?0x79766e:0x626c73));
   m.rect(x+24,y+20,42,35,rgb(0x92928c));m.rect(x+90,y+28,31,38,rgb(0x505962));
  }
 }
 rounded(m,-154,-113,1908,1126,235,rgb(0x73797a));
 rounded(m,-145,-104,1890,1108,225,rgb(0x292f36));
 rounded(m,-95,-54,1790,1008,194,rgb(0x878a85));
 rounded(m,-86,-45,1772,990,184,rgb(0x555e63));
 float total=2*(1838-2*210)+2*(1056-2*210)+2*std::numbers::pi_v<float>*210;
 for(float j=0;j<total;j+=28){
  auto a=perimeter(-119,-78,1838,1056,210,j),b=perimeter(-119,-78,1838,1056,210,j+13);
  m.line(a,b,1.5f,rgb(0xc2ae78));
 }
 for(float x:{-79.f,1607.f})for(int i=0;i<20;i++){
  float y=160+i*29.f;m.rect(x,y,72,27,rgb(0x313940));
  for(float dx:{0.f,36.f}){m.rect(x+dx,y,34,1.3f,rgb(0x959b9a));m.rect(x+dx,y+26,34,1.3f,rgb(0x959b9a));}
  m.rect(x+35,y,1,27,rgb(0x959b9a));
  for(int side=0;side<2;side++)if((i+side)%4!=0){
   float px=x+side*36.f+5;auto c=rgb((i+side)%3==0?0x9e4851:(i+side)%3==1?0xa4aaa9:0x465b74);
   rounded(m,px,y+5,25,16,3,rgb(0x151b21));rounded(m,px,y+4,24,14,3,c);m.rect(px+7,y+5,10,12,rgb(0x38434c));m.rect(px+2,y+6,2,3,rgb(0xe6ddc5));
  }
 }
 for(int i=0;i<16;i++)for(float y:{4.f,887.f}){
  float x=145+i*87.f;m.disk(x+3,y+4,11,rgb(0x3b4344),14);m.disk(x,y,9,rgb(0x50674e),18);m.disk(x-2,y-2,5,rgb(0x718365),14);
 }
 return m;
}
inline Mesh stadium(bool crowd,int surface=0,int lineWidth=2){
 constexpr unsigned surfaces[4][3]={{0x314c3c,0x366749,0x487c56},{0x2d343a,0x41464b,0x484e54},{0x26364a,0x3a5775,0x426484},{0x203c2c,0x254c36,0x305b40}};
 auto& colors=surfaces[std::clamp(surface,0,3)];
 Mesh m;
 if(crowd){
  rounded(m,25,38,1550,824,145,rgb(0x363e46));rounded(m,33,46,1534,808,139,rgb(0x69747b));
  rounded(m,45,58,1510,784,129,rgb(0xd2d0c3));rounded(m,54,67,1492,766,121,rgb(0x858b88));
  rounded(m,63,75,1474,750,112,rgb(0x101820));
  for(int row=0;row<10;row++){
   float d=row*10.3f,x=72+d,y=84+d,w=1456-2*d,h=732-2*d,r=103-d*.65f;
   rounded(m,x,y,w,h,r,rgb(row%2?0x26313d:0x303b45));
   rounded(m,x+1.7f,y+1.7f,w-3.4f,h-3.4f,r-1.7f,rgb(0x18212b));
  }
  // Continuous inner concourse, guardrail, two dugouts and original T3A colours.
  rounded(m,180,180,1240,540,30,rgb(0x070e16));rounded(m,183,183,1234,534,28,rgb(0x80293b));
  rounded(m,187,187,1226,526,25,rgb(0xc8bfb0));rounded(m,191,191,1218,518,23,rgb(0x111a21));
  for(int i=0;i<12;i++){
   float x=220.f+i*97.f;auto c=rgb(i%2?0x9d2a40:0xd9c4a0);
   m.rect(x,189,83,5,c);m.rect(x,706,83,5,c);
  }
  for(float x:{673.f,823.f}){
   rounded(m,x,713,105,21,4,rgb(0x111923));rounded(m,x+2,715,101,17,3,rgb(0x627786));
   for(int i=0;i<6;i++)m.rect(x+5+i*16.f,717,13,12,rgb(0x3b505c));
  }
  for(float x:{188.f,1412.f})for(float y:{192.f,708.f}){
   rounded(m,x-13,y-12,26,24,3,rgb(0x101923));m.rect(x-10,y-9,20,18,rgb(0x3b4b59));
   for(int i=0;i<4;i++)for(int j=0;j<3;j++)m.rect(x-8+i*4.5f,y-7+j*5.f,3,3,rgb(0xe1e8df));
  }
 }else m.rect(-500,-350,2600,1600,rgb(0x151b23));
 rounded(m,205,197,1190,506,18,rgb(colors[0]));
 for(int i=0;i<10;i++)m.rect(left+i*112,top,112,bottom-top,rgb(colors[1+i%2]));
 auto c=rgb(0xe4e9d9);float line=std::clamp(lineWidth,1,5)+.6f;
 m.line({left,top},{right,top},line,c);m.line({right,top},{right,bottom},line,c);m.line({right,bottom},{left,bottom},line,c);m.line({left,bottom},{left,top},line,c);
 m.line({800,top},{800,bottom},line-.1f,c);m.ring(800,450,92,line-.1f,c,112);m.disk(800,450,3,c);
 return m;
}
inline void glow(Mesh& m,float x,float y,float r,Color c){
 // Transparent radial triangles; drawn with straight-alpha blending.
 for(int i=0;i<20;i++){
  float a=2*std::numbers::pi_v<float>*i/20,b=2*std::numbers::pi_v<float>*(i+1)/20;
  Color edge=c;edge.a=0;
  m.vertices.push_back(v(x,y,c));m.vertices.push_back(v(x+r*std::cos(a),y+r*std::sin(a),edge));m.vertices.push_back(v(x+r*std::cos(b),y+r*std::sin(b),edge));
 }
}
inline Mesh celebration(float seconds,int side){
 Mesh m;
 if(seconds<0||seconds>=4)return m;
 float envelope=std::clamp((4-seconds)/1.2f,0.f,1.f);
 for(int i=0;i<12;i++){
  bool onRight=side==0?i>=6:side<0;
  float x=(onRight?1430.f:170.f)+std::sin(i*1.8f)*27,y=235+i%6*86.f;
  Color flare=rgb(onRight?0xffa04f:0xff6150);flare.a=.85f*envelope;
  glow(m,x,y,21+4*std::sin(seconds*5+i),flare);Color core=rgb(0xffe6a9);core.a=envelope;glow(m,x,y,6,core);
  for(int j=0;j<4;j++){
   float t=std::fmod(seconds*.65f+j*.25f+i*.13f,1.f);
   Color smoke=rgb(onRight?0xe5dfd9:0xe8c6c1);smoke.a=(1-t)*.18f*envelope;
   glow(m,x+(onRight?1:-1)*t*42,y-t*40,12+t*26,smoke);
  }
  for(int j=0;j<8;j++){
   float a=j*std::numbers::pi_v<float>/4+i;float t=std::fmod(seconds*.8f+i*.21f,1.f);
   float r=t*37;Color spark=rgb(0xffd485);spark.a=(1-t)*envelope;
   glow(m,x+r*std::cos(a),y+r*std::sin(a),3.5f,spark);
  }
 }
 return m;
}
inline Mesh nets(const Match& g,bool effects){
 Mesh m;auto wire=rgb(0xd3ddd8),shade=rgb(0x192d28);
 for(int side:{-1,1}){
  float x=side<0?left:right;
  auto point=[&](float u,float v){float y=mouthTop+(mouthBottom-mouthTop)*v;float wave=0;
   if(effects&&g.goalSide==side){float local=(y-g.impactY)/48;wave=12*g.impactPower*std::exp(-3.2f*float(g.goalAge)-local*local)*std::abs(std::sin(float(g.goalAge)*17))*std::sin(v*std::numbers::pi_v<float>)*u*u;}
   return Vec{x+side*(depth*u+wave),y};};
  for(int j=0;j<20;j++){float a=j/20.f,b=(j+1)/20.f;Vec p=point(0,a),q=point(1,a),r=point(1,b),s=point(0,b);m.tri(p,q,r,shade);m.tri(p,r,s,shade);}
  for(int j=0;j<20;j++)for(int i=0;i<5;i++){
   float u=i/5.f,v=j/20.f,u2=(i+1)/5.f,v2=(j+1)/20.f;
   m.line(point(u,v),point(u2,v2),.8f,wire);m.line(point(u2,v),point(u,v2),.8f,wire);
  }
  for(int j=0;j<20;j++)m.line(point(1,j/20.f),point(1,(j+1)/20.f),1.4f,wire);
  m.line(point(0,0),point(1,0),2,wire);m.line(point(0,1),point(1,1),2,wire);
  auto color=rgb(side<0?0xbd4054:0x4b83c6);
  m.line({x,mouthTop},{x,mouthBottom},7,rgb(0x101820));m.line({x,mouthTop},{x,mouthBottom},4.5f,color);
  for(float y:{mouthTop,mouthBottom}){m.disk(x,y,5.5f,rgb(0x111820));m.disk(x,y,4,color);m.disk(x-1,y-1,1.5f,rgb(0xece4ce));}
 }
 return m;
}
inline void drawNumber(Mesh& m,Vec p,int number,float size,Color color){
 constexpr unsigned digits[]={0x3f,0x06,0x5b,0x4f,0x66,0x6d,0x7d,0x07,0x7f,0x6f};
 constexpr float segments[7][4]={{0,0,1,0},{1,0,1,1},{1,1,1,2},{0,2,1,2},{0,1,0,2},{0,0,0,1},{0,1,1,1}};
 number=std::clamp(number,0,99);int count=number>=10?2:1;
 for(int i=0;i<count;i++){
  int digit=count==2&&i==0?number/10:number%10;
  float x=p.x-(count==2?1.2f:.5f)*size+i*1.4f*size,y=p.y-size;
  for(int j=0;j<7;j++)if(digits[digit]&(1u<<j)){
   const auto& a=segments[j];m.line({x+a[0]*size,y+a[1]*size},{x+a[2]*size,y+a[3]*size},size*.22f,color);
  }
 }
}
inline Mesh avatarMesh(const Profile& profile,Vec p={800,450}){
 Mesh m;m.disk(p.x+3,p.y+4,18,rgb(0x1b332c),32);
 m.ring(p.x,p.y,23,2,rgb(0xe6c690),32);
 m.disk(p.x,p.y,16,rgb(0x121820),32);m.disk(p.x,p.y,13,rgb(avatarColors[std::clamp(profile.color,0,5)]),32);
 drawNumber(m,p,profile.number,5.6f,rgb(0xffffff));return m;
}
inline Mesh ballMesh(int style=0){
 constexpr unsigned palettes[4][4]={{0x8f9b99,0xc6c9bd,0xe9e8dc,0x2d3440},{0xb49a39,0xe0c347,0xffe66a,0x544822},{0xad592b,0xe28836,0xffa44e,0x593525},{0xa5b0b5,0xe1e5e5,0xffffff,0x6c7b82}};
 auto& c=palettes[std::clamp(style,0,3)];
 Mesh m;m.disk(802,453,ballRadius,rgb(0x203a30),32);m.disk(800,450,ballRadius,rgb(0x121820),40);
 m.disk(800,450,8.f,rgb(c[0]),48);
 m.disk(799.6f,449.4f,7.4f,rgb(c[1]),48);
 m.disk(799.2f,448.9f,6.5f,rgb(c[2]),48);m.disk(800,450,3.2f,rgb(c[3]),5);
 for(int i=0;i<5;i++){float a=i*2*std::numbers::pi_v<float>/5;m.line({800+3*std::cos(a),450+3*std::sin(a)},{800+7.4f*std::cos(a),450+7.4f*std::sin(a)},.8f,rgb(0x414951));}
 m.disk(797.5f,447.5f,1.6f,rgb(0xffffff),16);return m;
}
inline Mesh goalNeedles(float age,int side){
 Mesh m;if(age<0||age>=3)return m;
 float t=std::min(age/.65f,1.f);float move=1-(1-t)*(1-t);
 float alpha=std::clamp((3-age)/.45f,0.f,1.f);
 for(int i=0;i<3;i++){
  float y=87+i*15.f;
  {
   const float dir=side>0?-1.f:1.f;
   float base=800+dir*(86+move*55+i*7),tip=base+dir*(41-i*4);
   Color c=rgb(side>0?0xe35d68:0x6fa3d5);c.a=alpha;
   m.tri({base,y-3},{tip,y},{base,y+3},c);
   Color gold=rgb(0xe1c28c);gold.a=alpha;m.line({base-dir*15,y},{base,y},1.5f,gold);
  }
 }
 return m;
}
inline Mesh hud(const Match& g){
 Mesh m;
 rounded(m,583,14,434,52,13,rgb(0x0a1018));
 rounded(m,587,10,426,52,12,rgb(0x232a34));
 rounded(m,589,12,154,48,10,rgb(0x702e3c));rounded(m,857,12,154,48,10,rgb(0x294d72));
 rounded(m,745,12,110,48,9,rgb(0x151a23));
 m.rect(760,57,80,2,rgb(0xc5a876));
 for(float x:{613.f,987.f}){m.disk(x,36,12,rgb(0x121820),40);m.disk(x,36,9,rgb(x<800?0xc4495b:0x5a96d0),40);m.disk(x-2,33,3,rgb(0xecd4c2),22);}
 if(g.goalSide||g.paused){rounded(m,682,76,236,52,10,rgb(0x111923));m.rect(695,124,210,2,rgb(0xb99c74));}
 return m;
}
}

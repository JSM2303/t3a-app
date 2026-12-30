#pragma once
#include <algorithm>
#include <cmath>
#include <vector>
#include <cstdint>
#include <numbers>
namespace t3a {
struct Vec { float x{}, y{}; };
struct Color { float r,g,b,a; };
struct Vertex { float x,y,r,g,b,a; };
inline constexpr float W=1600, H=900;
inline constexpr Color rgb(std::uint32_t c){return {((c>>16)&255)/255.f,((c>>8)&255)/255.f,(c&255)/255.f,1};}
inline Vertex v(float x,float y,Color c){return {2*x/W-1,1-2*y/H,c.r,c.g,c.b,c.a};}
struct Mesh {
  std::vector<Vertex> vertices;
  void tri(Vec a,Vec b,Vec c,Color t){vertices.push_back(v(a.x,a.y,t));vertices.push_back(v(b.x,b.y,t));vertices.push_back(v(c.x,c.y,t));}
  void rect(float x,float y,float w,float h,Color c){
    tri({x,y},{x+w,y},{x+w,y+h},c);tri({x,y},{x+w,y+h},{x,y+h},c);
  }
  void disk(float x,float y,float r,Color c,int n=24){
    for(int i=0;i<n;i++){float a=2*std::numbers::pi_v<float>*i/n,b=2*std::numbers::pi_v<float>*(i+1)/n;
      tri({x,y},{x+r*std::cos(a),y+r*std::sin(a)},{x+r*std::cos(b),y+r*std::sin(b)},c);}
  }
  void line(Vec a,Vec b,float thick,Color c){
    float dx=b.x-a.x,dy=b.y-a.y,l=std::hypot(dx,dy);if(l<.001f)return;
    Vec o{-dy/l*thick*.5f,dx/l*thick*.5f};
    tri({a.x+o.x,a.y+o.y},{b.x+o.x,b.y+o.y},{b.x-o.x,b.y-o.y},c);
    tri({a.x+o.x,a.y+o.y},{b.x-o.x,b.y-o.y},{a.x-o.x,a.y-o.y},c);
  }
  void ring(float x,float y,float r,float t,Color c,int n=64){
    for(int i=0;i<n;i++){float a=2*std::numbers::pi_v<float>*i/n,b=2*std::numbers::pi_v<float>*(i+1)/n;
      line({x+r*std::cos(a),y+r*std::sin(a)},{x+r*std::cos(b),y+r*std::sin(b)},t,c);}
  }
};
struct Keys {bool left{},right{},up{},down{};};
inline Vec advance(Vec p,Keys k,double seconds){
  // Demo de entrada local, no simulación oficial de fútbol.
  const float dt=static_cast<float>(std::clamp(seconds,0.0,.05));
  float x=float(k.right)-float(k.left),y=float(k.down)-float(k.up),n=std::hypot(x,y);
  if(n>0){p.x+=x/n*450*dt;p.y+=y/n*450*dt;}
  p.x=std::clamp(p.x,260.f,1340.f);p.y=std::clamp(p.y,235.f,665.f);return p;
}
inline Mesh scene(bool crowd){
  Mesh m; m.rect(0,0,W,H,rgb(0x121820));
  m.rect(95,70,1410,760,rgb(0x25303a));
  if(crowd){
    for(int row=0;row<7;row++)for(int col=0;col<94;col++){
      const float x=115+col*14.5f;
      if(col%16==0)continue;
      const Color c=rgb(col<47?(col%5==0?0xe9e3d7:0xb93449):(col%5==0?0xd8e2ed:0x336fae));
      m.disk(x,92+row*14.f,4.4f,c,8);m.disk(x,808-row*14.f,4.4f,c,8);
    }
    for(int row=0;row<7;row++)for(int col=0;col<35;col++){
      float y=220+col*13.5f;
      m.disk(112+row*14.f,y,4.4f,rgb(col%5?0xac3044:0xe5dfd2),8);
      m.disk(1488-row*14.f,y,4.4f,rgb(col%5?0x336fae:0xe5dfd2),8);
    }
  }
  m.rect(220,195,1160,510,rgb(0x2a5744));
  for(int i=0;i<10;i++)m.rect(240+i*112,215,112,470,rgb(i%2?0x47775a:0x3b654e));
  auto c=rgb(0xe9ede3);
  m.line({240,215},{1360,215},3,c);m.line({1360,215},{1360,685},3,c);
  m.line({1360,685},{240,685},3,c);m.line({240,685},{240,215},3,c);
  m.line({800,215},{800,685},3,c);m.ring(800,450,92,3,c);
  // Malla de demostración original: sombra, tejido diagonal y tubos.
  for(int side:{-1,1}){
    float x=side<0?240.f:1360.f, back=x+side*34.f;
    m.rect(std::min(x,back),380,34,140,rgb(0x22382f));
    for(int i=0;i<10;i++){float y=380+i*14.f;m.line({x,y},{back,std::min(520.f,y+14)},1,rgb(0x9daaa5));m.line({x,y+14},{back,y},1,rgb(0x9daaa5));}
    m.line({x,380},{back,380},2,c);m.line({back,380},{back,520},2,c);m.line({back,520},{x,520},2,c);
    m.line({x,380},{x,520},6,rgb(side<0?0xc14a58:0x5593dc));
  }
  m.rect(490,22,620,28,rgb(0x411f29));m.rect(770,22,60,28,rgb(0xeadabe));
  return m;
}
inline Mesh marker(Vec p){
  Mesh m; m.disk(p.x+3,p.y+4,18,rgb(0x1b332c),32);
  m.ring(p.x,p.y,23,2,rgb(0xe6c690),32);
  m.disk(p.x,p.y,16,rgb(0x121820),32);m.disk(p.x,p.y,13,rgb(0xa83346),32);
  m.disk(p.x-4,p.y-4,4,rgb(0xf4dbd1),16);
  return m;
}
}

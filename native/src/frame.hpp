#pragma once
#include <cstdint>
#include <cmath>
#include <algorithm>
namespace t3a::bridge {
inline constexpr std::uint32_t magic=0x31413354,maxDiscs=128;
struct Disc {float x,y,r;std::uint32_t color;};
struct Frame {std::uint32_t id,count;float hx,hy;std::uint32_t red,blue,seconds;Disc discs[maxDiscs];};
static_assert(sizeof(Frame)==28+maxDiscs*16);
inline bool valid(const Frame& f){
 auto range=[](float n,float lo,float hi){return std::isfinite(n)&&n>=lo&&n<=hi;};
 if(f.id!=magic||f.count>maxDiscs||!range(f.hx,1,100000)||!range(f.hy,1,100000)||f.red>0x7fffffffu||f.blue>0x7fffffffu||f.seconds>0x7fffffffu)return false;
 for(unsigned i=0;i<f.count;++i){const auto& d=f.discs[i];if(!range(d.x,-1e6f,1e6f)||!range(d.y,-1e6f,1e6f)||!range(d.r,.01f,100000)||d.color>0xffffffu)return false;}
 return true;
}
}

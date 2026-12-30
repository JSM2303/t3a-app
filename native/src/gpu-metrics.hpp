#pragma once
#include <cstdint>
#include <algorithm>
namespace t3a::gpu {
struct Counters {
 std::uint64_t source=0,presented=0,dropped=0,raw=0;
 void received(){++source;}
 void shown(){++presented;}
 void skipped(){++dropped;}
 void key(){++raw;}
};
// Pixel-exact crop, never stretch a frame from a different window size.
struct Rect {int x,y,w,h;};
inline bool validCrop(Rect r,int w,int h){
 return r.x>=0&&r.y>=0&&r.w>0&&r.h>0&&r.x<=w&&r.y<=h&&r.w<=w-r.x&&r.h<=h-r.y;
}
inline unsigned rate(std::uint64_t n,double seconds){
 if(seconds<=0)return 0;
 return static_cast<unsigned>(std::min(100000.0,static_cast<double>(n)/seconds+.5));
}
}

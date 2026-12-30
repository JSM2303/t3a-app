#pragma once
#include <cstdint>
namespace t3a::present {
constexpr std::uint32_t magic=0x32503354, maxW=2560,maxH=1440;
struct Header {std::uint32_t marker,width,height,top,clientHeight,bytes,seq;};
static_assert(sizeof(Header)==28);
inline bool valid(const Header& h){
 return h.marker==magic&&h.width>0&&h.width<=maxW&&h.height>0&&h.height<=maxH&&
 h.clientHeight>0&&h.clientHeight<=10000&&h.top<h.clientHeight&&
 h.bytes==h.width*h.height*4;
}
}

#ifdef NDEBUG
#undef NDEBUG
#endif
#include "frame.hpp"
#include "visuals.hpp"
#include <cassert>
#include <limits>
int main(){
 using namespace t3a::bridge;
 Frame f{};f.id=magic;f.count=1;f.hx=420;f.hy=200;f.discs[0]={-26,18,15,0xaa1133};
 assert(valid(f));f.count=129;assert(!valid(f));f.count=1;f.discs[0].x=std::numeric_limits<float>::quiet_NaN();assert(!valid(f));
 auto m=t3a::stadium(true,2);assert(!m.vertices.empty());assert(!t3a::fans(0,1).empty());
}

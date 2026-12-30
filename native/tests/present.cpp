#include "present-frame.hpp"
int main(){
 using namespace t3a::present;
 Header h{magic,1920,1080,0,1080,1920*1080*4,1};
 if(!valid(h))return 1;
 h.bytes--;if(valid(h))return 2;
 h.bytes++;h.width=2561;if(valid(h))return 3;
 h.width=1920;h.top=1080;if(valid(h))return 4;
 h.top=0;h.marker=0;if(valid(h))return 5;
 return 0;
}
